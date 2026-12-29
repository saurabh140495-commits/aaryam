# Make "Chant for feedback" real, for every chant

## Review of the pasted approach

**What to keep:**
- The AI must not do the scoring. Scores come from measuring the audio and follow fixed rules, so the same recording always gets the same score. AI only turns the list of mistakes into friendly coaching.
- Rhythm is judged on proportions, not raw speed, so chanting slower or faster isn't punished.
- Svara (pitch) is judged on the rise and fall of the voice compared with your own baseline, not exact pitch. This keeps male and female voices fair.
- Mistakes are kept as a structured list with a severity level. The score weightings can be changed later.

**What has to change for this app:**
- **Python, FastAPI, Next.js and separate file storage won't run here.** This app runs on a hosting platform with no Python. The sound analysis will run inside the user's own phone or browser instead. It needs no server, is private and works instantly. Only the coaching text and the session scores go to the backend.
- **Per-sound (phoneme) accuracy is not achievable right now.** It needs a speech model trained on Vedic Sanskrit, and none is ready to use. V1 instead turns the recording into text and compares it, letter by letter, with the chant's transliteration. Vowel length counts (ā vs a, ī vs i) and so do the s / ś / ṣ sounds. This is an honest approximation and will be labelled as one.
- **No one needs to annotate timings by hand.** The expected rhythm comes from the chant text itself, using the Sanskrit metre rule: short syllables are 1 beat, long syllables are 2 beats. Pauses are expected at each daṇḍa (।). This works for every chant automatically, including new ones added in Admin.
- **Svara needs a reference.** Most chants have no svara marks. Each chant will therefore use one of three methods:
  1. the admin marks the svaras;
  2. a reference audio file is used (YouTube links can't be analysed);
  3. otherwise, the score measures how steady the voice is, shown as "Svara steadiness".
- **Recordings are not kept**, for privacy. Only the scores and the list of mistakes are saved.

## What the user will see (Practice)

1. Tap "Chant for feedback" and allow the microphone. The sound bars move with your real voice and a timer shows (up to 3 minutes). An optional "Play reference first" button appears if the chant has reference audio.
2. Tap Stop and a short "Listening to your chant…" step runs.
3. **Results:**
   - an overall score;
   - Pronunciation, Rhythm (laya) and Svara bars, the same style as today;
   - the chant text with problem syllables highlighted, so you can tap one to see the issue (e.g. "ā held too short", "pause missing at daṇḍa");
   - 1–2 coaching lines;
   - a "Try again" button.
4. **"Last session"** shows your real latest result for that chant. The last 7 attempts appear as a small trend line.
5. **Elder mode** shows one big button, the overall score and one simple tip only.
6. **Signed-out visitors** still get feedback; it just isn't saved.
7. **Japa count:** a finished attempt can optionally add one round to the counter.

## What admins get

Two new optional fields when editing a chant in Admin:
- **Svara marks**, entered syllable by syllable;
- a **reference recording** (an uploaded audio file).

## Scoring (fixed rules, weights adjustable)

- **Pronunciation:**
  - 50% letter-level match between the transcript and the chant;
  - 30% vowel-length accuracy (whether long vowels were held about twice as long);
  - 20% words left out or added.
- **Rhythm:** syllables are found from loudness peaks and lined up against the expected beat pattern. Scoring is 60% beat proportions, 25% pauses at daṇḍas, 15% steady tempo.
- **Svara:** the shape of your pitch compared with the reference or the svara marks. Without either, it measures steadiness.
- **Overall:** 40% pronunciation, 30% rhythm, 30% svara.
- **Severity:** each mistake is low, medium, high or critical. The two most important ones drive the coaching lines.

## Build steps

1. **Chant text tools:** split the transliteration into syllables, mark each short or long, and find daṇḍa positions. Tests will check this on the existing chants.
2. **Sound analysis in the browser:** recording, loudness envelope, detecting voice vs silence, syllable detection, pitch tracking, and lining up the user's timing against the expected pattern.
3. **Scoring and mistake list:** fixed rules plus tests that use synthetic recordings.
4. **Server step:** one call that sends the recording for transcription (nothing stored), then AI coaching from the mistake list. If AI is unavailable, plain template tips are used.
5. **Saved sessions:** a new practice-sessions table (only you can read your own), plus the chant's svara marks and reference-file fields.
6. **Screens:** replace the dummy Practice feedback with the real flow, and add the Admin fields.
7. **Checks:** run it in the browser with test recordings, then do a real-voice test on your phone.

## Honest limits for V1

- Pronunciation is approximate. It catches wrong vowel length, missing words and s/ś/ṣ swaps. It may miss finer points such as the ṭ / t difference.
- Svara is most reliable once a chant has svara marks or a reference recording.
- Scores should later be calibrated against a teacher grading about 20 recordings. Weights are kept in one place so they're easy to adjust.

## Technical details

- New files:
  - `src/lib/chant-prosody.ts` (IAST syllabifier, laghu/guru, daṇḍa map);
  - `src/lib/chant-analysis.ts` (Web Audio: RMS envelope, VAD, syllable nuclei by envelope peaks, YIN F0 to semitones vs median, constrained DTW);
  - `src/lib/chant-scoring.ts` (weights constant, error objects with severity);
  - `src/hooks/use-chant-recorder.ts` (MediaRecorder + AnalyserNode live levels);
  - `src/components/ChantFeedback.tsx`.
- Server function `chant.functions.ts`:
  - `transcribeAndCoach` sends audio to Lovable AI Gateway speech-to-text (`openai/gpt-transcribe`), with the chant transliteration as a prompt hint;
  - transcript normalized and aligned by weighted Levenshtein (vowel-length and sibilant substitutions weighted);
  - coaching via `openai/gpt-6-astra` on `/v1/responses`, streamed, strict JSON schema;
  - 402/429 errors fall back to template tips.
- Migration:
  - `practice_sessions` table (user_id, chant_slug, overall, pronunciation, rhythm, svara, svara_method, errors jsonb, duration_s, created_at) with GRANTs, RLS own-row select/insert and admin read;
  - `chants` gains `svara_marks jsonb` and `reference_audio_url text`, both nullable.
- Reference audio is analysed client-side once and cached in memory; YouTube links are skipped.
