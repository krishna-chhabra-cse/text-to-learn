# Requirements

This document says **what** Text-to-Learn must do. How it is built is covered in the other documents in this folder.

## 1. The idea

Text-to-Learn helps you study the topics you're weak in. It asks you questions, finds what to focus on, and breaks a huge topic into small, easy lessons. With an exam coming up, it plans what to study and when.

**What makes it different:** it doesn't only generate something to read. It checks that you actually learned it.

## 2. Who it is for

A **student studying alone**. Teachers building courses for classes are out of scope for now.

## 3. Core features (required by the assignment)

| ID | Requirement |
|---|---|
| R1 | A user can type any topic in free text and generate a course. |
| R2 | A course has a title, description, tags, **3–6 modules**, and **3–5 lessons** per module. |
| R3 | Each lesson has objectives, key topics, and suggested readings or external links. |
| R4 | Lesson content is made of blocks: heading, paragraph, code (only when relevant), video, and multiple-choice question (MCQ). |
| R5 | Each lesson ends with **4–5 MCQs**, each with an explanation of the correct answer. |
| R6 | The course syllabus is navigable: sidebar layout, course overview page, lesson page. |
| R7 | Users can sign up, log in and log out with Auth0. |
| R8 | Courses are saved in the database. A user can see and reopen their own courses. |
| R9 | Each lesson can show a related YouTube video, found from an AI-written search query. |
| R10 | A user can get a lesson explained in **English, Hindi or Hinglish**, as audio (`.mp3`) to play or download. |
| R11 | A user can download a lesson (text, code, MCQs) as a styled PDF. |
| R12 | The app shows clear loading states and friendly error messages. |

## 4. Our own features

### 4.1 Teach it back
After a lesson, the student explains it in their own words (feedback in English). The AI replies with what was **right**, what was **missed**, and what was **wrong**.

### 4.2 Exam Planner
| ID | Requirement |
|---|---|
| E1 | The student enters the exam type (MST, EST, quiz, other), the exam date, and when they are free to study. |
| E2 | The student adds a syllabus and study material as pasted text or a text-based PDF. |
| E3 | The AI reads the material and lists the topics with an estimated size for each. |
| E4 | The student rates their confidence in each topic. |
| E5 | **Our code (not the AI)** builds the timetable. Weak and large topics get more time, and revision days come before the exam. |
| E6 | Each planned topic can be opened as a lesson with a quiz and Teach it back. |
| E7 | If a study day is missed, the plan is recalculated. |

**Honesty rule.** If the work does not fit in the free time, the app says so with real numbers (for example "you need about 20 hours but have 10") and lets the student choose:
- **Plan A, fit my time:** study high-priority weak topics properly, skim medium ones, and clearly list what is skipped.
- **Plan B, cover everything:** show how many hours per day that would need.

The app never pretends everything fits and never drops a topic silently.

**Why code builds the timetable:** it must be accurate, give the same result for the same input, and be testable. It also saves AI quota.

### 4.3 Stretch features (only if time allows)
- **Placement quiz:** a few questions before generating, so the course skips what the student already knows.
- **Mistake notebook:** wrong quiz answers come back later, explained differently, with progress and scores.

## 5. Quality requirements

| ID | Requirement |
|---|---|
| Q1 | Works on phone and desktop screens. |
| Q2 | API keys exist only on the backend and never in the repository. |
| Q3 | A user can only see and change their own data. |
| Q4 | All user input and all AI output is validated before it is saved. |
| Q5 | The app protects free API quotas: usage limits, and caching of lessons, videos and audio. |
| Q6 | Before an upload, the app tells the student that the material is sent to the AI service, may be used and reviewed by the provider, and should not contain personal or sensitive information. |
| Q7 | Important logic (validation, scheduling) has automated tests, and every pull request runs checks in CI. |

## 6. Out of scope for now

- Teacher or classroom features
- Scanned or handwritten notes
- Notifications and reminders
- Payments
- A native mobile app
- Public share links and full-course PDF export

## 7. Priority order

1. Core features (R1–R12), deployed
2. Teach it back
3. Exam Planner
4. Placement quiz
5. Mistake notebook

If time runs short, features are cut from the bottom.

## 8. Deliverables

- A live, public URL
- This GitHub repository with a detailed commit history and a clear README
- A 5-minute video showing prompt input, course generation, and the code architecture

## 9. Decisions

| Question | Decision |
|---|---|
| Can visitors generate courses without logging in? | **No, login is required.** Courses belong to a user, and it protects the free AI quota from strangers. |
| Can the AI provider use uploaded material? | **Yes, on the free tier.** Google's [Gemini API terms](https://ai.google.dev/gemini-api/terms) (checked December 2026) say unpaid usage may be used to improve Google's products and may be read by human reviewers, and advise against sending sensitive or personal information. The app must warn the student before an upload (Q6). |
| Maximum size of uploaded material? | **5 MB per PDF**, to keep processing time and AI quota use reasonable. To be re-checked after testing. |
| How does the student rate confidence? | **Three levels: weak, okay, strong.** Quick to answer and simple for the timetable code to use. |
