# Run "Chant for feedback" AI through your Cloudflare AI Gateway

## Goal
Chant feedback makes two AI calls. The first turns your recording into text, which gives the pronunciation score. The second writes the coaching tips. Both calls will go through **your own Cloudflare AI Gateway** instead of Lovable's built-in AI. In Cloudflare you choose which model runs each call:
- a **Cloudflare-native model** (Workers AI, e.g. Whisper for speech-to-text and Llama/Qwen/Gemma for coaching), or
- a **model on your own servers**, connected to the gateway as a Custom Provider.

Scores still come from the fixed rules running in the browser. AI only transcribes and coaches, as it does today.

## What you need to share from Cloudflare
1. **Account ID**: Cloudflare dashboard, right sidebar.
2. **AI Gateway name (ID)**: AI → AI Gateway → your gateway.
3. **API token** with the "Workers AI: Read" and "AI Gateway: Run" permissions. This is needed for Workers AI models.
4. **Gateway auth token**: only if you turned on "Authenticated Gateway". Recommended, so nobody else can spend through your gateway.
5. **For a self-hosted model** (optional):
   - the Custom Provider slug you created in the gateway (e.g. `my-llm`);
   - the model name it serves;
   - the provider's own API key, if it has one.
   Your server must offer an OpenAI-style API (`/v1/chat/completions` and, for speech, `/v1/audio/transcriptions`). vLLM, Ollama, LocalAI and faster-whisper-server all do this.

I'll ask you to enter the tokens in secure secret boxes. They are never saved in the app's database or code.

## What admins get (Admin → new "AI settings" tab)
- **Provider switch:** Cloudflare AI Gateway (default once set up), Lovable built-in (fallback), or Off.
- **Speech-to-text model** and **Coaching model**: each one is either Workers AI or Custom Provider, plus a model name field. Examples: `@cf/openai/whisper-large-v3-turbo`, `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, `custom-my-llm/qwen2.5-7b`.
- **Fallback:** if Cloudflare fails, either use Lovable AI or skip AI and use the free rule-based tips. You pick which.
- **Who can use AI:**
  - signed-in members only. Signed-out visitors still get rhythm and svara scores, plus a gentle note: "Sign in to receive detailed guidance on your pronunciation and personal coaching from your practice." It comes with a Sign in button;
  - no daily attempt limits. Signed-in members can practise as often as they like.
- **"Test connection" button:** sends a short sample clip and a sample coaching request, then shows the result, model and response time of each.
- **Usage panel:** attempts today and this month, split by provider, plus failures. Detailed cost stays in Cloudflare's own dashboard.

The secret keys themselves are not shown or edited here; only whether each one is set.

## What users see
Nothing changes for members. If signed-out access is turned on, visitors get the full pronunciation score and coaching within their daily limit. If the limit is reached or the AI is off, they see a gentle "AI check unavailable — rhythm and svara still scored" note.

## Build steps
1. You add the Cloudflare secrets (I'll prompt for them).
2. Add a settings table and a usage log for AI calls.
3. Add a provider layer that sends both calls to Cloudflare, Lovable or neither, based on the admin settings.
4. Add the Admin "AI settings" tab, with the test button and the usage panel.
5. Update chant feedback so it respects the limits and signed-out access.
6. **Test now:**
   - Run "Test connection" against your gateway with Workers AI Whisper and Llama.
   - Run a full chant attempt in the browser.
   - Confirm the requests show up in your Cloudflare gateway logs.
   - If you share a Custom Provider, test it the same way.

## Limits to know
- Workers AI Whisper handles Sanskrit as ordinary speech. Accuracy should be similar to the current setup and may be slightly lower, so pronunciation scoring stays an approximation.
- Small open models write simpler coaching. Mistakes are still supplied by the scoring rules, so tips stay grounded.
- Workers AI has a free daily allowance. Usage beyond it is billed by Cloudflare to your account.

## Technical details
- Secrets:
  - `CF_ACCOUNT_ID`, `CF_GATEWAY_ID`, `CF_API_TOKEN`;
  - optional `CF_AIG_TOKEN` (sent as the `cf-aig-authorization` header);
  - optional `CF_CUSTOM_PROVIDER_KEY`.
- Endpoints:
  - Transcription on Workers AI: `https://gateway.ai.cloudflare.com/v1/{acct}/{gw}/workers-ai/{model}` (base64 audio input).
  - Transcription on a custom provider: `.../custom-{slug}/v1/audio/transcriptions` (multipart).
  - Coaching: the OpenAI-compatible `.../compat/chat/completions` with `model: "workers-ai/@cf/..."` or `"custom-{slug}/{model}"`, `response_format` json_schema, falling back to parsing a JSON block when the model ignores the schema.
- New `src/lib/ai-provider.server.ts` with `transcribe()` and `coach()`, which pick Cloudflare, Lovable or none. The current Lovable code is moved there unchanged as the fallback.
- Migration:
  - `ai_settings`: a single row holding the provider, models, fallback, signed-out flag and limits. Admins can write it; the server reads it.
  - `ai_usage`: id, user_id or hashed visitor id, kind, provider, model, ok, ms, created_at. Admins can read it; inserts go through the server only.
- New public server functions for signed-out use. They enforce the visitor daily limit through `ai_usage` and an IP+UA hash.
- Admin server functions: `getAiSettings`, `saveAiSettings`, `testAiConnection` and `getAiUsage`, each checking the admin role.
- `AGENTS.md` gets a rule: AI calls go through the provider layer, chosen in admin settings.
