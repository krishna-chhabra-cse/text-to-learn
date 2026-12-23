# How Red Mind works

[Back to the project](../README.md) · [Operating costs](costs.md)

The production deployment runs a static React client and an Express function on the same Vercel origin. The application uses an Auth0 session cookie. Browser requests carry a separate account identifier to catch stale tabs after an account switch. The server derives ownership from the signed-in identity.

```mermaid
sequenceDiagram
    actor Student
    participant App as React
    participant API as Express
    participant Auth as Auth0
    participant DB as Atlas
    participant AI as Gemini
    Student->>App: Sign in
    App->>API: GET /login or /google
    API->>Auth: OpenID Connect redirect
    Auth-->>API: Callback and session
    App->>API: GET /account and /courses
    API->>DB: Find records for this owner
    DB-->>App: Progress and summaries via API
    Student->>App: Submit topic or PDF
    App->>API: POST /courses or /pdf
    API->>API: Check session, quota and input
    API->>AI: Request structured lessons
    AI-->>API: Three modules with three lessons each
    API->>API: Validate content
    API->>DB: Save private course
    API-->>App: Course without source pages
    Student->>App: Complete lesson or exam
    App->>API: POST /progress
    API->>DB: Write per-account progress key
```

## Narration

The lesson player requests English by default. Students can switch to Hindi or Hinglish while written lessons remain in English. The server validates the language, asks Gemini for a script, then requests MP3 audio from ElevenLabs. Saved clips are keyed by learner, course, lesson, language and voice. English audio stays with the course. MongoDB stores translations separately to keep course documents small. Replaying a saved clip does not consume the daily generation allowance.

## Code map

| Area | Implementation |
| --- | --- |
| Navigation, topic builder and lesson view | [app.jsx](../client/app.jsx), [Design.jsx](../client/Design.jsx), [RichLesson.jsx](../client/RichLesson.jsx) |
| Account snapshots, queued progress writes and retry | [Account.jsx](../client/Account.jsx) |
| Session middleware, owner checks, limits, storage and credentials | [accounts.mjs](../accounts.mjs) |
| Content generation, tutor, quizzes, audio and video | [server.mjs](../server.mjs) |
| PDF extraction, page evidence and export | [materials.mjs](../materials.mjs), [Study.jsx](../client/Study.jsx), [notes.js](../client/notes.js) |
| Timed attempts, mastery and certification | [MockExam.jsx](../client/MockExam.jsx), [Analytics.jsx](../client/Analytics.jsx), [Certificate.jsx](../client/Certificate.jsx) |

## Storage boundaries

- **Courses** contain owner-scoped modules, optional extracted PDF pages and optional certificate data. The API omits source pages from list responses. Uploaded PDF bytes are parsed in memory. The PDF chat checks quoted text against extracted pages before showing a citation.
- **Progress** stores separate keys for lesson completion, quizzes, mock attempts, flashcards, teach-back misunderstandings (`gaps-<course>`), challenges, study days and planning. Writes are queued in the browser. Last write wins across devices.
- **Narration** sends a lesson to Gemini and the resulting script to ElevenLabs. Atlas stores finished clips outside the course summary. A repeat request for the same lesson and voice reuses the audio. A transcript and optional browser voice cover provider failures.
- **Recommendations** send lesson titles and keywords to YouTube when requested. The client also accepts YouTube links and loads the privacy-enhanced embedded player.
- **Public verification** uses a random credential ID. It returns only the display name, course title, issue date and ID. The server requires all nine completion indices before issuance. Revocation clears the record.
- **Runtime storage** uses SQLite on disk in local mode and memory on Vercel for short-lived caches. Signed-in quizzes are saved in MongoDB with their course. Production persistence requires MongoDB. A cold start can invalidate transient caches.

## Limits and release process

On Vercel, ordinary generation requests share daily limits of 30 per account and 800 across the app. Narration has separate limits of two new successful clips per account and 60 globally, with six attempts per account and 180 globally per UTC day. These controls do not replace provider spending limits.

[GitHub Actions](../.github/workflows/ci.yml) installs the lockfile, builds the app and runs unit and browser tests. Vercel builds from the connected main branch independently. Member browser tests use a temporary identity. A real Google sign-in and paid provider checks belong in a separate release check.
