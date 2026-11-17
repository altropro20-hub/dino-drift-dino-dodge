CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX profiles_username_lower ON public.profiles (lower(username));
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read profiles" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, username)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'username', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

CREATE TABLE public.races (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  host_id uuid NOT NULL,
  guest_id uuid NOT NULL,
  laps int NOT NULL DEFAULT 3 CHECK (laps BETWEEN 1 AND 10),
  seed int NOT NULL DEFAULT floor(random() * 1000000000)::int,
  status text NOT NULL DEFAULT 'invited' CHECK (status IN ('invited','accepted','declined','finished')),
  winner_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.races TO authenticated;
GRANT ALL ON public.races TO service_role;
ALTER TABLE public.races ENABLE ROW LEVEL SECURITY;
CREATE POLICY "players read race" ON public.races FOR SELECT TO authenticated USING (auth.uid() IN (host_id, guest_id));
CREATE POLICY "host creates race" ON public.races FOR INSERT TO authenticated WITH CHECK (auth.uid() = host_id AND host_id <> guest_id);
CREATE POLICY "players update race" ON public.races FOR UPDATE TO authenticated USING (auth.uid() IN (host_id, guest_id));
ALTER TABLE public.races REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.races;