# Text-to-Learn

> Type any topic. Get a complete, structured online course: modules, lessons, quizzes, videos, and more.

**Status:** 🚧 In development (Week 1: design and setup). Live demo link coming in Week 2.

## What it does (planned)

- **Prompt to course:** enter a topic like "Intro to React Hooks" and get a course title, description, and 3–6 modules with 3–5 lessons each.
- **Rich lessons:** objectives, key topics, explanations, code examples, a related YouTube video, and a 4–5 question quiz with explanations.
- **Saved courses:** log in with Auth0 and come back to your courses any time.
- **Hinglish audio:** listen to a lesson explained in Hinglish.
- **PDF export:** download a lesson to read offline.

## Tech stack

| Part | Tools |
|---|---|
| Frontend | React, Vite, React Router, Tailwind CSS |
| Backend | Node.js, Express, Zod (validation) |
| Database | MongoDB Atlas with Mongoose |
| Auth | Auth0 (JWT access tokens) |
| AI | Google Gemini (text, translation, text-to-speech) |
| Videos | YouTube Data API v3 (called from the backend only) |
| Quality | ESLint, Prettier, Vitest, GitHub Actions CI |
| Hosting | Vercel (frontend), Render (backend) |

## Project structure

```
text-to-learn/
├── client/   # React frontend (deployed to Vercel)   - coming in Week 2
├── server/   # Express backend (deployed to Render)  - coming in Week 2
└── docs/     # Requirements, architecture, data model, API contract, decisions
```

## Design docs

Coming this week in [`docs/`](docs/).

## Getting started

Setup instructions will be added once the app code exists.

## Roadmap

- [ ] Week 1: design and setup
- [ ] Week 2: basic app deployed (first live link)
- [ ] Week 3: login and database
- [ ] Week 4: AI course generation
- [ ] Weeks 5–6: course and lesson screens
- [ ] Week 7: videos, PDF export, Hinglish audio
- [ ] Week 8: extras and polish
- [ ] Week 9: final docs and demo video
