# Direct `supabase.from()` → RPC Migration Audit

ADR-0001 forbids direct table queries from the client because custom-auth users
have `auth.uid() = NULL`, so RLS silently fails. Every read/write must go
through a `SECURITY DEFINER` RPC that resolves the caller via
`get_session_context(session_token)`.

**Total call sites:** 46 across 16 tables.
**Bootstrap-exempt** (allowed by ESLint): `src/contexts/AuthContext.tsx`,
`src/hooks/useCustomAuth.ts`.

---

## Tier A — RPC already exists, just swap the call (LOW risk, ~1 hr)

| Call site | Table | Op | Existing RPC |
|---|---|---|---|
| `pages/CompanyDashboard.tsx:103` | compliance_documents | SELECT | `get_compliance_documents` |
| `hooks/useComplianceDocuments.ts:50,77` | compliance_documents | SELECT (fallback) | `get_compliance_documents` — **keep as fallback or delete** |
| `hooks/useComplianceDocuments.ts:210,330` | compliance_documents | SELECT (single, for audit/delete) | needs `get_compliance_document_by_id` (new) |
| `components/NewIssueModal.tsx:64,81,144` | vehicles, drivers, issues | SELECT/INSERT | `get_vehicles`, `get_drivers`, `create_issue` |
| `components/compliance/ChecklistCompletionModal.tsx:88,110` | vehicles, drivers | SELECT | `get_vehicles`, `get_drivers` |
| `components/EditDriverModal.tsx:120` | drivers | UPDATE | needs `update_driver` (new) |
| `components/AddDriverModal.tsx:86` | drivers | INSERT | needs `create_driver` (new) |
| `components/AddVehicleModal.tsx:110` | vehicles | INSERT | needs `create_vehicle` (new) |
| `pages/Settings.tsx:70` | user_profiles | UPDATE (self) | `update_user_profile` |
| `components/SecurityManagement.tsx:81,91,140,160` | user_profiles, user_credentials | SELECT/UPDATE | `get_user_profiles`, `update_user_credential` |
| `components/PermissionsModal.tsx:114,140,155` | user_credentials, user_profiles | UPDATE | `update_user_permissions`, `update_user_credential` |
| `components/EditUserForm.tsx:38` | locations | SELECT | `get_user_locations` |
| `components/EditCredentialForm.tsx:37,80` | locations, user_credentials | SELECT/UPDATE | `get_user_locations`, `update_user_credential` |
| `components/InitialCredentialSetup.tsx:70` | user_credentials | INSERT | `create_user_credential` |
| `components/ConvertToCredentialModal.tsx:84` | user_credentials | INSERT | `create_user_credential` |
| `components/security/SessionManagementModal.tsx:86` | user_sessions | SELECT/DELETE | `get_user_sessions` + needs `revoke_user_session` |
| `hooks/useRecommendationHistory.ts:41` | recommendation_history | SELECT | needs `get_recommendation_history` (new) |

## Tier B — needs new RPC (MEDIUM risk, ~3-4 hrs)

These tables have **no write RPC** today. Each needs a SECURITY DEFINER
function with `get_session_context()` + multi-tenancy `company_id` enforcement.

| Table | Operations needed | Files |
|---|---|---|
| `chemical_inventory` | UPDATE (stock), INSERT, UPDATE | `hooks/useInventory.ts:206,290,306` |
| `vehicle_operating_costs` | UPSERT | `hooks/useTripProfitability.ts:316` |
| `customers` | INSERT, UPDATE, SELECT-by-id | `hooks/useCRM.ts:148,174,250` |
| `orders` | INSERT, UPDATE | `hooks/useCRM.ts:217,281` |
| `order_items` | INSERT | `hooks/useCRM.ts:240` |
| `support_tickets` | INSERT, UPDATE | `hooks/useCRM.ts:316,341` |
| `customer_interactions` | INSERT, UPDATE, SELECT-by-customer | `hooks/useCRM.ts:371,399,416` |
| `vehicles` | UPDATE | `update_vehicle` exists — verify it covers fields used |
| `drivers` | INSERT, UPDATE | needs `create_driver`, `update_driver` |

## Tier C — billing surface, needs design decision (HIGH risk)

These touch Stripe/subscription state. Some reads may be OK as direct selects
if RLS is enforced via Supabase auth (not custom auth). Confirm before
migrating.

| Call site | Table | Op |
|---|---|---|
| `hooks/useSubscription.ts:84` | billing_history | SELECT |
| `hooks/useSubscription.ts:99` | subscription_plans | SELECT (public catalog?) |
| `hooks/useSubscription.ts:118` | subscribers | SELECT/UPSERT |

## Tier D — already exempt / OK as-is

| Call site | Reason |
|---|---|
| `contexts/AuthContext.tsx:68` | bootstrap (ESLint exempt) |
| `hooks/useCustomAuth.ts:187` | bootstrap (ESLint exempt) |
| `**/*storage.from('compliance-documents')` | storage bucket, not a table — out of scope |

---

## Recommended migration order

1. **Tier A swaps** — pure refactor, no SQL. Land in 1 PR.
2. **Tier B writes** — add 9 RPCs in one migration, then refactor call sites.
3. **Tier C** — design review with you on Stripe surface before touching.

## New RPCs required (Tier A + B)

```
get_compliance_document_by_id(session_token, document_id)
get_recommendation_history(session_token, limit?, offset?)
revoke_user_session(session_token, target_session_id)
create_driver(session_token, input_data)
update_driver(session_token, driver_id, updates)
create_vehicle(session_token, input_data)
update_chemical_inventory(session_token, chemical_id, updates)
create_chemical_inventory(session_token, input_data)
upsert_vehicle_operating_costs(session_token, vehicle_id, costs)
create_customer(session_token, input_data)
update_customer(session_token, customer_id, updates)
get_customer_by_id(session_token, customer_id)
create_order(session_token, input_data)        -- includes order_items in payload
update_order(session_token, order_id, updates)
create_support_ticket(session_token, input_data)
update_support_ticket(session_token, ticket_id, updates)
create_customer_interaction(session_token, input_data)
update_customer_interaction(session_token, interaction_id, updates)
get_customer_interactions_by_customer(session_token, customer_id)
```

Each must:
- `SECURITY DEFINER`, `SET search_path = public`
- Resolve `(uid, company_id, role)` via `get_session_context(session_token)`
- Enforce `company_id = ctx.company_id` on every row touched
- `INSERT` paths must set `company_id := ctx.company_id` (never trust client)
- Return the affected row(s) so callers can update local state without a refetch
