/**
 * Role-based permission matrix — single source of truth.
 *
 * Used by AppSidebar to filter nav items, and by Dashboard / module components
 * to gate widgets. Keep all role-vs-feature decisions here.
 *
 * Roles: owner | manager | fleet_manager | technician | compliance_officer | driver
 *        super_admin / system_admin are treated as owner-equivalent.
 */

export type AppRole =
  | 'owner'
  | 'manager'
  | 'fleet_manager'
  | 'technician'
  | 'compliance_officer'
  | 'driver'
  | 'super_admin'
  | 'system_admin';

export type NavKey =
  | 'dashboard'
  | 'fleet'
  | 'drivers'
  | 'routes'
  | 'issues'
  | 'compliance'
  | 'crm'
  | 'inventory'
  | 'users'
  | 'billing'
  | 'analytics'
  | 'settings';

/** Granular widget keys used inside dashboard / module pages */
export type WidgetKey =
  // Dashboard overview widgets
  | 'overview.kpis'
  | 'overview.fleetStats'
  | 'overview.complianceWidgets'
  | 'overview.financials'
  | 'overview.profitability'
  | 'overview.costRecommendations'
  | 'overview.maintenance'
  // Analytics page widgets
  | 'analytics.kpis'
  | 'analytics.profitability'
  | 'analytics.costRecommendations'
  | 'analytics.financials'
  // Billing
  | 'billing.viewPlanName'
  | 'billing.manageSubscription'
  | 'billing.invoiceHistory'
  // Module-level capabilities
  | 'fleet.financials'
  | 'drivers.fullProfile'
  | 'issues.create'
  | 'issues.update';

export interface RolePermissions {
  nav: NavKey[];
  widgets: WidgetKey[];
  /** Render a dedicated dashboard component for this role instead of the generic one */
  dashboardVariant?: 'driver';
}

const OWNER: RolePermissions = {
  nav: [
    'dashboard', 'fleet', 'drivers', 'routes', 'issues', 'compliance',
    'crm', 'inventory', 'users', 'billing', 'analytics', 'settings',
  ],
  widgets: [
    'overview.kpis', 'overview.fleetStats', 'overview.complianceWidgets',
    'overview.financials', 'overview.profitability', 'overview.costRecommendations',
    'overview.maintenance',
    'analytics.kpis', 'analytics.profitability', 'analytics.costRecommendations', 'analytics.financials',
    'billing.viewPlanName', 'billing.manageSubscription', 'billing.invoiceHistory',
    'fleet.financials', 'drivers.fullProfile', 'issues.create', 'issues.update',
  ],
};

export const ROLE_PERMISSIONS: Record<AppRole, RolePermissions> = {
  owner: OWNER,
  super_admin: OWNER,
  system_admin: OWNER,

  manager: {
    nav: ['dashboard', 'fleet', 'drivers', 'routes', 'issues', 'compliance',
          'crm', 'inventory', 'billing', 'analytics'],
    widgets: [
      'overview.kpis', 'overview.fleetStats', 'overview.complianceWidgets',
      'overview.maintenance',
      'analytics.kpis', // overview metrics only, no financials/profitability
      'billing.viewPlanName', // view-only, no manage
      'fleet.financials', 'drivers.fullProfile', 'issues.create', 'issues.update',
    ],
  },

  fleet_manager: {
    nav: ['dashboard', 'fleet', 'drivers', 'routes', 'issues'],
    widgets: [
      'overview.fleetStats', 'overview.maintenance',
      'drivers.fullProfile', 'issues.create', 'issues.update',
    ],
  },

  technician: {
    nav: ['fleet', 'drivers', 'issues'],
    widgets: [
      'overview.maintenance',
      'issues.create', 'issues.update',
    ],
  },

  compliance_officer: {
    nav: ['dashboard', 'compliance', 'issues', 'drivers'],
    widgets: [
      'overview.complianceWidgets',
    ],
  },

  driver: {
    nav: [], // driver gets a dedicated minimal dashboard, no sidebar nav
    widgets: [],
    dashboardVariant: 'driver',
  },
};

const FALLBACK: RolePermissions = { nav: ['dashboard'], widgets: [] };

export const getRolePermissions = (role?: string | null): RolePermissions => {
  if (!role) return FALLBACK;
  return ROLE_PERMISSIONS[role as AppRole] ?? FALLBACK;
};

export const canSeeNav = (role: string | undefined | null, key: NavKey): boolean =>
  getRolePermissions(role).nav.includes(key);

export const canSeeWidget = (role: string | undefined | null, key: WidgetKey): boolean =>
  getRolePermissions(role).widgets.includes(key);
