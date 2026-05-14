
-- Allow owners and managers to update any user profile
create policy "Owners and managers can update any user profile"
on public.user_profiles
for update
using (
  (auth.uid() is not null)
  and (get_current_user_role() = any (array['owner'::user_role, 'manager'::user_role]))
)
with check (
  (auth.uid() is not null)
  and (get_current_user_role() = any (array['owner'::user_role, 'manager'::user_role]))
);
