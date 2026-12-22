# Learnova | Text-to-Learn

[Open Learnova](https://learnova-aztask.vercel.app)

Guests can read the React Hooks sample. Choose **Continue with Google**, **Create account** or **Sign in** to build and save study materials. Auth0 manages identity. The server checks the session and course ownership before serving private content.

## Study tools

- Generate a nine-lesson course from a topic with Gemini.
- Test recall with quizzes, review missed concepts and explain a lesson to the AI tutor.
- Listen in Hinglish, print a lesson or build an exam plan.
- Earn XP, track a streak and unlock module challenges.

## Local development

Use Node 24 and Edge. Run `npm ci`, copy `.env.example` to `.env` if missing, and configure Auth0 below. Run `npm run build` and `npm start`. Open http://127.0.0.1:48126. Without Auth0 only the sample is available. Rebuild after editing the React source in client/. The server entry is server.mjs and the account middleware is accounts.mjs.

Run `node --test accounts.test.mjs` and, with the server running, `npx playwright test guest.spec.mjs learnova.spec.mjs`. Member UI tests use simulated accounts. Live provider tests need an authenticated browser and may use credits.

## Production

Vercel serves the built page and api/index.js. Configure APP_ORIGIN with the production HTTPS origin, a separate SESSION_SECRET, the provider variables and MONGODB_URI in Vercel. Register /callback and / on that origin in Auth0 and enable Google OAuth2 for the application. Signed-in courses and progress use Atlas. Serverless quiz and audio caches only last for the lifetime of the instance. Requests are limited per account and globally each UTC day.

### Gemini setup

Copy `.env.example` to `.env` if missing. Paste your Google AI Studio key after `GEMINI_API_KEY=` and save. Refresh the dashboard. The server reads the file on each request. System environment variables take priority. Key detection checks presence only. Generate a new course to verify access. Keep the key private and never prefix it with VITE_.

### Lesson quizzes

Start quiz sends the selected lesson and topic to Gemini on first use. SQLite caches four questions per lesson. Review next shows missed concepts from the latest completed attempt in this browser. Retry uses the same questions. Set LIVE_QUIZ=1 to include the optional integration test with the saved What is Machine Learning? lesson.

### Teach it back

Get AI feedback sends the lesson and your explanation (up to 2,000 characters) to Google Gemini. Learnova keeps feedback in the current lesson view only. Check keywords runs locally. The optional LIVE_QUIZ tests also exercise the AI tutor.

### Hinglish audio

Set ELEVENLABS_API_KEY in .env and optionally ELEVENLABS_VOICE_ID. Listen in Hinglish sends the lesson to Gemini and the resulting script to ElevenLabs. Gemini Flash Latest is used if the configured model returns 404 or 503. SQLite stores transcripts and MP3s per lesson and voice. LIVE_AUDIO=1 enables a browser playback test using the saved machine learning course and may use credits.

## Account setup for local Learnova

Use the built app at http://127.0.0.1:48126 for sign-in. The Vite preview is for UI development only.

1. In https://manage.auth0.com create a Regular Web Application. Set Allowed Callback URLs to http://127.0.0.1:48126/callback and Allowed Logout URLs to http://127.0.0.1:48126/ . Save both.
2. Optional for cloud sync. In https://cloud.mongodb.com create a cluster. Allow your current IP and create a database user with readWrite on learnova. Copy the Drivers connection URI and replace placeholders with the database credentials. URL-encode special characters in the credentials.
3. Fill AUTH0_DOMAIN (hostname only), AUTH0_CLIENT_ID, AUTH0_CLIENT_SECRET and MONGODB_URI in the ignored root .env file. Keep SESSION_SECRET private and stable. For a fresh installation generate it with Node crypto.randomBytes(32).toString('hex').
4. Restart the running server after configuration. Run npm start if stopped. Sign in, create a course, complete a lesson, then reopen after signing in again to verify persistence. Run node --test accounts.test.mjs for the simulated repository check.

Local courses and browser progress stay separate from accounts. With Auth0 configured, signed-in courses and progress use separate per-user SQLite storage until MONGODB_URI is set. Enabling Atlas switches storage without migrating existing records. Progress writes sync per key with last-write-wins behavior. Refresh before switching devices. Quizzes and narration remain cached on the server's local SQLite disk. Keep this server on loopback. Public deployment needs a production origin, HTTPS, restricted guest access, and API usage limits.

## PDF study and flashcards

In a signed-in account, open **Build a course from a PDF**. Choose a text PDF up to 2 MB, 150 pages and 180,000 extracted characters. The server discards the file after parsing. Extracted text is stored with the private course and sent to Gemini for course generation and PDF questions. Pages without text are skipped. Use OCR first for scanned notes.

Open **Chat with PDF** to ask questions. Page references come from matching exact quotes to the saved text. These checks do not establish the accuracy of generated explanations. The visible chat lasts until the course view closes.

Open **Flashcards** on any personal course to generate nine questions. **Again** schedules the card for ten minutes later. **Got it** advances through one, three, seven and fourteen days. Reviews sync with the rest of your account progress. Run `node --test accounts.test.mjs materials.test.mjs` for storage and citation checks.

## Course library and study resources

Signed-in students can search, rename and permanently delete their own courses. Deletion removes saved course material and associated study progress. Download a course PDF from the course view or a lesson PDF from an individual lesson. Start a quiz before downloading the lesson to include its questions and answer key.

Open Watch on YouTube to search using the lesson topic and keywords, then paste a YouTube link to play it in Learnova. For automatic recommendations set YOUTUBE_API_KEY on the server using a key restricted to YouTube Data API v3. Restart or redeploy after changing it. The server sends lesson titles and key concepts to YouTube when the student requests recommendations. Search and pasted links work without a key.

## Timed AI mock exams

Open a saved course and choose a 5, 10 or 15 minute exam. Gemini generates one multiple-choice question per lesson. Each course keeps the latest attempt and its deadline in the signed-in student's progress. Leaving the course does not pause the timer. If it expires while closed, reopening the course finalizes the saved answers. Wait for the saved indicator before switching devices.

Each question is worth one point. Skips earn zero. Review the module scores, incorrect and skipped concepts, practice prompts and links to the corresponding lessons. A successful retake replaces the last attempt. Timing and scoring run in the browser for personal practice. This is unsuitable for proctored grading.

Run node --test accounts.test.mjs materials.test.mjs mock.test.mjs and, with the local app running, npx playwright test. Set LIVE_QUIZ=1 and LIVE_AUDIO=1 to include live provider tests that use API credits with a temporary sample course. These tests simulate a signed-in account. If ElevenLabs is unavailable, students can still read the transcript or select a browser voice where supported.

## Lessons, analytics and certificates

New lessons include an objective, worked example, key takeaway and, where relevant, a highlighted code sample. Generated code is displayed as text and never executed. Open a previously saved lesson and choose **Add AI example and takeaway** to upgrade it with Gemini. The lesson and course PDFs include saved examples and code.

**Learning analytics** uses the last seven calendar days of study activity across courses. Pick a course to see accuracy for each lesson, calculated from the most recent four-question quiz and one question per lesson from the last completed mock exam. Untested lessons are marked with a dash. The dashboard shows up to six recent exam scores from the last 30 saved results. The suggested daily task prioritizes the lowest accuracy, then untested lessons.

After marking all nine lessons complete, reopen the course, enter a public display name and choose **Issue public certificate**. Issuing is optional. The server checks course ownership and saved completion, creates a unique credential ID and stores a snapshot of the name, course title and date on the course. Anyone with the verification URL can see those fields and the ID. The link verifies self-reported completion only. It does not verify identity or exam performance. Renaming the course leaves the issued credential unchanged. Revocation or course deletion disables the link. Downloaded copies remain with their recipients. LinkedIn sharing opens a composer and never posts automatically.

Run npx playwright test milestones.spec.mjs mock.spec.mjs guest.spec.mjs learnova.spec.mjs for the main browser checks. The certificate workflow uses a temporary SQLite student and simulated API routing. Public missing-record checks use the configured site directly.
