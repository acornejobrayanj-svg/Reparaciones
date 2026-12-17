/*
# Restrict ReparaCel tables to authenticated technicians

1. Scope
- Removes anonymous Data API privileges from `profiles` and `repairs`.
- Keeps authenticated read and write privileges required by the application.

2. Security changes
- Anonymous clients cannot reach workshop tables.
- Authenticated clients remain subject to the existing owner-scoped RLS policies.

3. Important notes
- No rows or columns are removed.
- The public registration and login flow continues to use Supabase Auth; workshop records require an authenticated session.
*/

REVOKE ALL PRIVILEGES ON TABLE public.profiles FROM anon;
REVOKE ALL PRIVILEGES ON TABLE public.repairs FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.repairs TO authenticated;
