# LiterAI

LiterAI is a literacy practice app for K-12 students and English learners. It includes phonics games, reading comprehension, conversation practice, story prompts, and local progress tracking.

## Run locally

```bash
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

If API keys are missing, the app stays usable in labeled demo mode.

## Environment variables

Copy `.env.example` to `.env` only if you have keys. Do not commit real secrets.

- `OPENAI_API_KEY` — live Talking Buddy replies and generated passages
- `VITE_HUGGINGFACE_API_KEY` / `HUGGINGFACE_API_KEY` — optional hard-word lookup
- `VITE_GEMINI_API_KEY` / `GEMINI_API_KEY` — reserved for optional live generation
- `OPENAI_API_KEY`, `GEMINI_API_KEY`, or Google Cloud Vision credentials — server-side Word Drawing vision check. Keep these off the client and out of `VITE_` variables. If none is set, the drawing page uses a labeled local shape checker as a fallback.

## Progress

Completed activities are saved in the browser on `/progress`. No account is required.
