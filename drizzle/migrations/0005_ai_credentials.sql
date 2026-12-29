CREATE TABLE public.ai_credentials (
  name text PRIMARY KEY CHECK (name IN ('CF_ACCOUNT_ID','CF_GATEWAY_ID','CF_API_TOKEN','CF_AIG_TOKEN','CF_CUSTOM_PROVIDER_KEY')),
  ciphertext text NOT NULL,
  iv text NOT NULL,
  hint text NOT NULL DEFAULT '',
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.ai_credentials TO service_role;
REVOKE ALL ON public.ai_credentials FROM anon, authenticated;
ALTER TABLE public.ai_credentials ENABLE ROW LEVEL SECURITY;
COMMENT ON TABLE public.ai_credentials IS 'AES-GCM encrypted Cloudflare credentials. Service role only; written via admin-checked server functions.';