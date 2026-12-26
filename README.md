# LevelUp — AI-Powered Programming Quiz

LevelUp generates fresh programming interview questions with Google Gemini.
Pick a topic (JavaScript, Python, Java, C, C++, HTML, SQL) and a difficulty
(Easy, Medium, Hard, or Interview Focus), answer 10 multiple-choice questions,
get instant feedback with explanations, and finish with a list of subtopics to revise.

**Live app:** https://skilluup.netlify.app/
**Code:** https://github.com/Asad-ms/SkillUpWeb

## Features

- AI-generated questions — a new set every quiz, never the same paper twice
- 7 topics × 4 difficulty levels, including an Interview Focus mode
- Instant correct/wrong feedback with a one-line explanation
- Progress bar, live score, and a results screen with focus areas
- Light/dark mode toggle that remembers your choice
- Quiz history saved in your browser (last score shown on the home screen)
- Mobile-friendly, no sign-up needed

## How it works

```
Browser (index.html + script.js)
   │  POST { topic, difficulty }
   ▼
Netlify Function (netlify/functions/generate-questions.js)
   │  adds the secret API key, asks Gemini for JSON questions
   ▼
Google Gemini API (gemini-3.5-flash-lite, falls back to gemini-3.6-flash / gemini-3.8-flash)
```

The Gemini API key lives only in a Netlify environment variable (`API_KEY`)
and is used inside the serverless function. It is never sent to the browser
and never appears in this repository.

## Tech used

- HTML, CSS, vanilla JavaScript (no framework, no build step)
- Netlify hosting + Netlify Functions (serverless backend)
- Google Gemini API with structured JSON output (response schema)

## Run it yourself

1. Clone this repo and deploy it on Netlify (or run `netlify dev` locally).
2. In Netlify → Site settings → Environment variables, add `API_KEY`
   with your Google AI Studio API key.
3. Redeploy. Open the site, pick a topic, and play.

Opening `index.html` directly shows the UI, but question generation needs
the Netlify Function, so use the live site or `netlify dev` for a full quiz.

## Author

Shaik Mohammed Asad — 2026 B.E. Computer Science (AI) graduate.
