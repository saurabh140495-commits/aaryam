CREATE TABLE public.ai_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  provider text NOT NULL DEFAULT 'cloudflare' CHECK (provider IN ('cloudflare','lovable','off')),
  stt_model text NOT NULL DEFAULT '@cf/openai/whisper-large-v3-turbo',
  coach_model text NOT NULL DEFAULT 'workers-ai/@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  fallback text NOT NULL DEFAULT 'rules' CHECK (fallback IN ('lovable','rules')),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.ai_settings TO authenticated;
GRANT ALL ON public.ai_settings TO service_role;
ALTER TABLE public.ai_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "signed in read ai settings" ON public.ai_settings FOR SELECT TO authenticated USING (true);
CREATE POLICY "admins insert ai settings" ON public.ai_settings FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE POLICY "admins update ai settings" ON public.ai_settings FOR UPDATE TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
INSERT INTO public.ai_settings (id) VALUES (1) ON CONFLICT DO NOTHING;

CREATE TABLE public.ai_usage (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  kind text NOT NULL,
  provider text NOT NULL,
  model text,
  ok boolean NOT NULL,
  ms integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ai_usage_created ON public.ai_usage(created_at DESC);
GRANT SELECT, INSERT ON public.ai_usage TO authenticated;
GRANT ALL ON public.ai_usage TO service_role;
ALTER TABLE public.ai_usage ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own usage insert" ON public.ai_usage FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "admins read usage" ON public.ai_usage FOR SELECT TO authenticated USING (public.has_role(auth.uid(),'admin'));