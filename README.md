# Red Mind

[![Red Mind CI](https://github.com/krishna-chhabra-cse/text-to-learn/actions/workflows/ci.yml/badge.svg)](https://github.com/krishna-chhabra-cse/text-to-learn/actions/workflows/ci.yml)
[**Open Red Mind**](https://redmind.cv) · [Five-minute demo](https://krishnachhabra.cv/#project-red-mind) · [Presentation](docs/Red-Mind.pdf) · [Architecture](docs/architecture.md) · [API cost guide](docs/costs.md)

Red Mind turns a topic or a text PDF into a nine-lesson course. Students practice recall, explain an idea to an AI tutor and use their mistakes to choose what to study next.

![Red Mind home with Google sign-in and a React Hooks sample](docs/screenshots/home-1440.png)

## Try the learning loop

1. **Explore** the public React Hooks course without signing in. Sign in with Google or email to create and save private materials.
2. **Build** a course from a topic or a PDF. Each of three modules contains three lessons with objectives, examples and key concepts. Programming lessons support highlighted, copyable snippets.
3. **Practice** with a lesson quiz, a teach-back exercise or spaced flashcards. Listen in English, Hindi or Hinglish, download study notes or find a related video. If your teach-back shows a misunderstanding, Red Mind saves it and asks you again after 2 days, then 7. Two correct answers fix it.
4. **Check understanding** with a 5, 10 or 15 minute mock exam. Review explanations and return to the exact lesson behind each missed question.
5. **Track progress** in the dashboard. After completing all nine lessons, optionally issue a revocable, shareable completion certificate.

![Dark dashboard with course creation and a searchable library](docs/screenshots/dashboard-1440.png)

<details>
<summary>See the lesson reader, analytics and mobile layouts</summary>

![Desktop course outline and lesson](docs/screenshots/lesson-1440.png)
![Seven-day activity, score history and review target](docs/screenshots/analytics.png)

<p align="center">
  <img src="docs/screenshots/home-390.png" width="31%" alt="Phone landing page">
  <img src="docs/screenshots/dashboard-390.png" width="31%" alt="Phone dashboard in dark mode">
  <img src="docs/screenshots/lesson-390.png" width="31%" alt="Phone lesson selector and objective">
</p>

Screenshots use sample student data. The theme follows the device until a student chooses light or dark mode.

</details>

## Judge walkthrough

Open the [sample lesson](https://www.redmind.cv/#/courses/1/module/1/lesson/1) while signed out. Sign in to create a private course and try the following steps.

1. Enter **Binary Search**. Look for a descriptive course title, three tags and a nine-lesson outline. Library search accepts the original prompt or a tag.
2. Bookmark lesson two, refresh and use Back to revisit lesson one. A private link requires the same account.
3. Download a lesson PDF before opening the quiz. The first export requests four questions and their explanations. If the quiz service is unavailable, the app still exports the notes and shows a warning. Whole-course PDFs cover the lessons without generating nine quizzes.
4. Try explaining why binary search works on any list. Ask the tutor to check your reasoning, then revisit the sorted-input requirement. Take a timed exam to see which lessons need more work.

## Architecture

```mermaid
flowchart LR
  UI["React + Vite<br/>course reader and dashboard"] -->|HTTPS| API["Express on Vercel<br/>session and ownership checks"]
  API <-->|OpenID Connect| ID["Auth0<br/>Google and email"]
  API <-->|private courses and progress| DB[("MongoDB Atlas")]
  API -->|structured content| AI["Gemini"]
  API -->|narration script| TTS["ElevenLabs"]
  API -->|lesson keywords| YT["YouTube Data API"]
  UI -->|local PDF export| PDF["jsPDF"]
  UI -->|video playback| Player["YouTube embedded player"]
```

The browser receives the course summary and lesson content. Extracted PDF pages stay on the server for grounded questions. [Read the data flow, storage model and limitations](docs/architecture.md).

## Run locally

Use Node.js 24 and npm. The guest sample works without credentials.

```sh
npm ci
npm run build
npm start
```

Open [127.0.0.1:48126](http://127.0.0.1:48126). Rebuild after editing the client and restart after changing server code or credentials. The build bundles the UI into one HTML file and updates the tracked root `index.html`.

### Enable private study tools

Copy `.env.example` to `.env` without overwriting existing settings. Keep keys out of Git and browser code.

| Variables | Purpose |
| --- | --- |
| `AUTH0_DOMAIN`, `AUTH0_CLIENT_ID`, `AUTH0_CLIENT_SECRET`, `SESSION_SECRET` | Auth0 Regular Web Application and a stable, random session secret |
| `MONGODB_URI` | Atlas cloud sync. Local signed-in development can use SQLite instead |
| `GEMINI_API_KEY`, `GEMINI_MODEL` | Generation, coaching, PDF answers and narration scripts |
| `ELEVENLABS_API_KEY` | Optional text-to-speech key for Mike (English, Hindi and Hinglish) |
| `YOUTUBE_API_KEY` | Optional recommendations. Restrict the key to YouTube Data API v3 |
| `APP_ORIGIN` | Exact public HTTPS origin for production, without a trailing slash |

Register `http://127.0.0.1:48126/callback` as the Auth0 callback and `http://127.0.0.1:48126/` as the logout URL. Enable the desired connections. Generate a session secret locally with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## Demo and source tour

The [recording](https://krishnachhabra.cv/videos/redmind.mp4) combines the public site and a live course with an isolated learner using the deployed interface and local application backend. It uses real AI responses and shortens generation waits. The demo certificate is an example. Only certificates issued on the live site can be verified there.

At **4:15**, follow the code from the [React course form](client/app.jsx) to [session and ownership checks](accounts.mjs), [generation and validation](server.mjs), and MongoDB persistence. The [architecture guide](docs/architecture.md) includes the request sequence.

Production uses [redmind.cv](https://redmind.cv), which redirects to the canonical www host. The Auth0 callback is `https://www.redmind.cv/callback` and logout returns to `https://www.redmind.cv/`. Set `APP_ORIGIN` to `https://www.redmind.cv` in production.

## Testing

```sh
npm test
npm run test:browser
```

The browser suite uses Microsoft Edge locally and Playwright Chromium in GitHub Actions. It starts the built app automatically. For local Chromium use `npx playwright install chromium` and run with `CI=1` and no server already listening. The workflow runs on pushes, pull requests and manual dispatch. It builds from the lockfile, runs unit tests and exercises guest access plus simulated student flows at widths from 320 to 1440 pixels. No paid API credentials are needed in CI.

- Set `LIVE_QUIZ=1` and `LIVE_AUDIO=1`, then run `npx playwright test quiz.live.spec.mjs audio.live.spec.mjs` for opt-in provider checks. These use sample lessons and consume API credits.
- Set `SCREENSHOTS=1` and run `npx playwright test layout.spec.mjs` to refresh the screenshots.
- Set `TEST_URL` to a deployment origin and run `npx playwright test guest.spec.mjs layout.spec.mjs mock.spec.mjs milestones.spec.mjs` for public route checks and isolated member UI tests.

## Deploy

Connect the GitHub repository to Vercel with `main` as the production branch. The checked-in [Vercel configuration](vercel.json) builds the client and routes API traffic to [api/index.js](api/index.js). Configure production secrets, Atlas access and the production Auth0 callback and logout URLs before deploying. Vercel deployment and GitHub checks run independently.

## Limits and privacy

- Upload only material you can share with the configured AI provider. Text PDFs are limited to 2 MB, 150 pages and 180,000 extracted characters. Scanned images require OCR.
- Generated explanations and answer keys can be wrong. Review source evidence before relying on them. Never run generated code without review.
- A certificate records self-reported completion. Its public link exposes the chosen name, course title, issue date and credential ID. Revocation or course deletion disables the link. Existing downloads remain with their recipients.
- Exams are for personal practice. Timing and scoring run in the browser. The dashboard retains up to 30 recent results and charts the latest six.
