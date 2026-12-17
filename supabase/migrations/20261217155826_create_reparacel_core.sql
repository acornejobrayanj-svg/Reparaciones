/*
# Create ReparaCel workshop data model

1. New tables
- `profiles`: one technician profile per authenticated account, including the display name.
- `repairs`: repair orders owned by the technician who created them, with customer, device, payment, delivery, and status data.

2. Important columns
- `profiles.id`: matches `auth.users.id` and is automatically generated from the signed-in account.
- `profiles.name`: technician name shown in the application.
- `repairs.user_id`: owner of the repair order, automatically populated from the signed-in account.
- `repairs.cost` and `repairs.advance`: monetary values with database checks ensuring a positive cost and advance no larger than cost.
- `repairs.received_date`: date the device entered the workshop.
- `repairs.delivery_date`: promised delivery date.
- `repairs.delivered`: whether the device was delivered.

3. Security
- Row level security is enabled on both tables.
- Authenticated users can only read, create, update, and delete their own profile and repair orders.
- Anonymous users have no access to workshop data.
- Data API privileges are granted only to authenticated users for the operations used by the app.

4. Notes
- Authentication uses Supabase email and password accounts.
- The app never accepts a technician owner id from the form; PostgreSQL assigns it from the authenticated session.
*/

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (char_length(trim(name)) BETWEEN 2 AND 100),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.repairs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  customer text NOT NULL CHECK (char_length(trim(customer)) BETWEEN 2 AND 100),
  phone text NOT NULL CHECK (phone ~ '^[0-9]{9}$'),
  device text NOT NULL CHECK (char_length(trim(device)) BETWEEN 2 AND 80),
  issue text NOT NULL CHECK (char_length(trim(issue)) BETWEEN 2 AND 200),
  cost numeric(10,2) NOT NULL CHECK (cost > 0),
  advance numeric(10,2) NOT NULL DEFAULT 0 CHECK (advance >= 0 AND advance <= cost),
  received_date date NOT NULL DEFAULT current_date,
  delivery_date date NOT NULL,
  delivered boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS repairs_user_id_idx ON public.repairs(user_id);
CREATE INDEX IF NOT EXISTS repairs_delivery_date_idx ON public.repairs(delivery_date);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repairs ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.repairs TO authenticated;

DROP POLICY IF EXISTS "Technicians can read own profile" ON public.profiles;
CREATE POLICY "Technicians can read own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Technicians can create own profile" ON public.profiles;
CREATE POLICY "Technicians can create own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Technicians can update own profile" ON public.profiles;
CREATE POLICY "Technicians can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Technicians can delete own profile" ON public.profiles;
CREATE POLICY "Technicians can delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = id);

DROP POLICY IF EXISTS "Technicians can read own repairs" ON public.repairs;
CREATE POLICY "Technicians can read own repairs" ON public.repairs FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Technicians can create own repairs" ON public.repairs;
CREATE POLICY "Technicians can create own repairs" ON public.repairs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Technicians can update own repairs" ON public.repairs;
CREATE POLICY "Technicians can update own repairs" ON public.repairs FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Technicians can delete own repairs" ON public.repairs;
CREATE POLICY "Technicians can delete own repairs" ON public.repairs FOR DELETE TO authenticated USING (auth.uid() = user_id);
