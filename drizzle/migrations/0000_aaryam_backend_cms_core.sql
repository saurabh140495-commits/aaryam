-- ============ roles ============
CREATE TYPE public.app_role AS ENUM ('admin', 'editor', 'member');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "own roles readable" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "admins read roles" ON public.user_roles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins manage roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ shared updated_at ============
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- ============ profiles ============
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text,
  full_name text,
  phone text,
  dob date,
  gender text,
  region text,
  mode text NOT NULL DEFAULT 'youth',
  theme text NOT NULL DEFAULT 'light',
  onboarded boolean NOT NULL DEFAULT false,
  birthday_message text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER profiles_touch BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE POLICY "own profile read" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "own profile insert" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "own profile update" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "admins read profiles" ON public.profiles
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "admins update profiles" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ panchang ============
CREATE TABLE public.panchang_days (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  date date NOT NULL UNIQUE,
  tithi text NOT NULL,
  nakshatra text NOT NULL,
  navamsha text NOT NULL DEFAULT '',
  yoga text,
  karana text,
  sunrise text NOT NULL DEFAULT '',
  sunset text NOT NULL DEFAULT '',
  auspicious_muhurta_start text NOT NULL DEFAULT '',
  auspicious_muhurta_end text NOT NULL DEFAULT '',
  rahu_kalam text NOT NULL DEFAULT '',
  gurudev_daily_message text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.panchang_days TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.panchang_days TO authenticated;
GRANT ALL ON public.panchang_days TO service_role;
ALTER TABLE public.panchang_days ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER panchang_touch BEFORE UPDATE ON public.panchang_days
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "published panchang public" ON public.panchang_days
  FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "admins manage panchang" ON public.panchang_days
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ rituals ============
CREATE TABLE public.rituals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL DEFAULT 'Daily',
  duration_minutes integer NOT NULL DEFAULT 15,
  overview text NOT NULL DEFAULT '',
  procedure_steps jsonb NOT NULL DEFAULT '[]'::jsonb,
  samagri_list jsonb NOT NULL DEFAULT '[]'::jsonb,
  audio_url text,
  dos_and_donts text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.rituals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.rituals TO authenticated;
GRANT ALL ON public.rituals TO service_role;
ALTER TABLE public.rituals ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER rituals_touch BEFORE UPDATE ON public.rituals
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "published rituals public" ON public.rituals
  FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "admins manage rituals" ON public.rituals
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ chants ============
CREATE TABLE public.chants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  text_sanskrit text NOT NULL DEFAULT '',
  text_transliterated text NOT NULL DEFAULT '',
  meaning text,
  recommended_count integer NOT NULL DEFAULT 108,
  audio_kind text NOT NULL DEFAULT 'file',
  audio_url text,
  reciter text,
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.chants TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.chants TO authenticated;
GRANT ALL ON public.chants TO service_role;
ALTER TABLE public.chants ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER chants_touch BEFORE UPDATE ON public.chants
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "published chants public" ON public.chants
  FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "admins manage chants" ON public.chants
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ festivals + foundation activity ============
CREATE TABLE public.festivals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  -- MM-DD so a parva highlights every year; date_override pins a single year.
  month_day text NOT NULL,
  date_override date,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'major',
  note text NOT NULL DEFAULT '',
  activity_event_id text,
  activity_title text,
  activity_time text,
  activity_duration_minutes integer,
  activity_venue text,
  activity_seva text,
  activity_registration boolean NOT NULL DEFAULT false,
  activity_stream_url text,
  activity_capacity integer,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (month_day)
);
GRANT SELECT ON public.festivals TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.festivals TO authenticated;
GRANT ALL ON public.festivals TO service_role;
ALTER TABLE public.festivals ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER festivals_touch BEFORE UPDATE ON public.festivals
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "published festivals public" ON public.festivals
  FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "admins manage festivals" ON public.festivals
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ live events + signups ============
CREATE TABLE public.live_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  speaker text NOT NULL DEFAULT '',
  date date NOT NULL,
  time text NOT NULL DEFAULT '',
  duration_minutes integer NOT NULL DEFAULT 60,
  channel text NOT NULL DEFAULT '',
  stream_url text,
  description text NOT NULL DEFAULT '',
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.live_events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.live_events TO authenticated;
GRANT ALL ON public.live_events TO service_role;
ALTER TABLE public.live_events ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER live_events_touch BEFORE UPDATE ON public.live_events
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "published events public" ON public.live_events
  FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "admins manage events" ON public.live_events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.event_signups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  -- free-form key: live event slug, parva activity id, or donation drive id
  event_key text NOT NULL,
  event_title text NOT NULL DEFAULT '',
  event_date date,
  kind text NOT NULL DEFAULT 'live',
  notify boolean NOT NULL DEFAULT true,
  attending boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, event_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_signups TO authenticated;
GRANT ALL ON public.event_signups TO service_role;
ALTER TABLE public.event_signups ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own signups" ON public.event_signups
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins read signups" ON public.event_signups
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- ============ donations ============
CREATE TABLE public.donation_classes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  sanskrit text NOT NULL DEFAULT '',
  purpose text NOT NULL DEFAULT '',
  detail text NOT NULL DEFAULT '',
  amounts jsonb NOT NULL DEFAULT '[]'::jsonb,
  unit text NOT NULL DEFAULT '',
  impact text NOT NULL DEFAULT '',
  accent text NOT NULL DEFAULT 'gold',
  sort_order integer NOT NULL DEFAULT 0,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.donation_classes TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.donation_classes TO authenticated;
GRANT ALL ON public.donation_classes TO service_role;
ALTER TABLE public.donation_classes ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER donation_classes_touch BEFORE UPDATE ON public.donation_classes
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "published classes public" ON public.donation_classes
  FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "admins manage classes" ON public.donation_classes
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.donation_drives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  class_slug text NOT NULL,
  title text NOT NULL,
  date date NOT NULL,
  time text NOT NULL DEFAULT '',
  venue text NOT NULL DEFAULT '',
  need text NOT NULL DEFAULT '',
  target numeric NOT NULL DEFAULT 0,
  raised numeric NOT NULL DEFAULT 0,
  volunteers boolean NOT NULL DEFAULT false,
  published boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.donation_drives TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.donation_drives TO authenticated;
GRANT ALL ON public.donation_drives TO service_role;
ALTER TABLE public.donation_drives ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER donation_drives_touch BEFORE UPDATE ON public.donation_drives
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "published drives public" ON public.donation_drives
  FOR SELECT TO anon, authenticated USING (published);
CREATE POLICY "admins manage drives" ON public.donation_drives
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

CREATE TABLE public.donations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  donor_name text,
  donor_phone text,
  class_slug text NOT NULL,
  drive_slug text,
  amount numeric NOT NULL CHECK (amount > 0),
  method text NOT NULL DEFAULT 'upi',
  upi_reference text,
  note text,
  status text NOT NULL DEFAULT 'pending',
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.donations TO authenticated;
GRANT ALL ON public.donations TO service_role;
ALTER TABLE public.donations ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER donations_touch BEFORE UPDATE ON public.donations
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "own donations read" ON public.donations
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own donations insert" ON public.donations
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins manage donations" ON public.donations
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- ============ payment settings (single row) ============
CREATE TABLE public.payment_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  upi_id text NOT NULL DEFAULT 'aaryamfoundation@upi',
  payee_name text NOT NULL DEFAULT 'Aaryam Foundation',
  qr_image_url text,
  instructions text NOT NULL DEFAULT 'Pay to the UPI ID above, then enter the 12-digit UPI reference number so the seva desk can confirm and issue your receipt.',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.payment_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.payment_settings TO authenticated;
GRANT ALL ON public.payment_settings TO service_role;
ALTER TABLE public.payment_settings ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER payment_settings_touch BEFORE UPDATE ON public.payment_settings
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE POLICY "payment settings public" ON public.payment_settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "admins manage payment settings" ON public.payment_settings
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

INSERT INTO public.payment_settings (id) VALUES (1);
