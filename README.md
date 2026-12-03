# Text-to-Learn

> Study the topics you're weak in: Text-to-Learn asks you questions, finds what to focus on, and breaks a huge topic into small, easy lessons. With an exam coming up, it plans what to study and when.

**Status:** 🚧 In development (Week 1: design and setup). Live demo link coming in Week 2.

## What it does (planned)

- **Prompt to course:** enter a topic like "Intro to React Hooks" and get a course title, description, and 3–6 modules with 3–5 lessons each.
- **Rich lessons:** objectives, key topics, explanations, code examples, a related YouTube video, and a 4–5 question quiz with explanations.
- **Saved courses:** log in with Auth0 and come back to your courses any time.
- **Hinglish audio:** listen to a lesson explained in Hinglish.
- **PDF export:** download a lesson to read offline.
- **Teach it back:** explain a lesson in your own words and see what you got right, missed, or got wrong.
- **Exam Planner:** add your syllabus, material and exam date, and get an honest study timetable.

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

- [Requirements](docs/requirements.md)
- [Architecture](docs/architecture.md)

More documents are coming this week in [`docs/`](docs/).

## Getting started

Setup instructions will be added once the app code exists.

## Roadmap

- [ ] Week 1: design and setup
- [ ] Week 2: basic app deployed (first live link)
- [ ] Week 3: login and database
- [ ] Week 4: AI course generation
- [ ] Weeks 5–6: course and lesson screens
- [ ] Week 7: videos, PDF export, Hinglish audio
- [ ] Week 8: Teach it back
- [ ] Weeks 9–10: Exam Planner
- [ ] Week 11: polish and stretch features
- [ ] Week 12: final docs and demo video
