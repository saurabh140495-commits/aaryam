ALTER TABLE public.chants ADD COLUMN IF NOT EXISTS svara_marks jsonb;
ALTER TABLE public.chants ADD COLUMN IF NOT EXISTS reference_audio_url text;

CREATE TABLE public.practice_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chant_slug text NOT NULL,
  overall integer NOT NULL,
  pronunciation integer NOT NULL,
  rhythm integer NOT NULL,
  svara integer NOT NULL,
  svara_method text NOT NULL DEFAULT 'steadiness',
  errors jsonb NOT NULL DEFAULT '[]'::jsonb,
  tips jsonb NOT NULL DEFAULT '[]'::jsonb,
  duration_s numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX practice_sessions_user_chant ON public.practice_sessions(user_id, chant_slug, created_at DESC);
GRANT SELECT, INSERT ON public.practice_sessions TO authenticated;
GRANT ALL ON public.practice_sessions TO service_role;
ALTER TABLE public.practice_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own sessions read" ON public.practice_sessions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own sessions insert" ON public.practice_sessions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins read sessions" ON public.practice_sessions FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));