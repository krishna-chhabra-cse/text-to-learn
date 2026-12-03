# Architecture

This document shows the main parts of Text-to-Learn and how they talk to each other. It describes the **planned** design; code arrives from Week 2.

## 1. Big picture

```mermaid
flowchart LR
    User([Student]) --> FE["Frontend<br/>React app on Vercel"]
    FE -- "login" --> Auth0[Auth0]
    FE -- "HTTPS + access token" --> BE["Backend<br/>Express API on Render"]
    BE -- "verify token, get profile" --> Auth0
    BE <--> DB[(MongoDB Atlas)]
    BE --> Gemini["Gemini<br/>text and speech"]
    BE --> YT[YouTube Data API]
```

| Part | Job |
|---|---|
| Frontend | Shows screens, sends requests, scores quizzes, creates the PDF in the browser |
| Backend | Checks login, validates data, calls outside services, holds every secret key |
| MongoDB Atlas | Stores users, courses, modules, lessons and study plans |
| Auth0 | Handles sign-up and login, and issues access tokens |
| Gemini | Writes outlines and lessons, translates to Hinglish, creates audio, gives Teach it back feedback |
| YouTube Data API | Finds a video for a lesson |

**Main rule: never trust the client.** The browser never holds a secret key and never talks to the database, Gemini or YouTube directly.

## 2. Inside the backend

A request passes through layers, and each layer has one job.

```mermaid
flowchart LR
    Req([Request]) --> R[routes] --> M[middlewares] --> C[controllers] --> S[services] --> Mo[models] --> DB[(Database)]
    S --> Ext[Gemini / YouTube]
```

| Folder | Job | Restaurant version |
|---|---|---|
| `routes/` | Lists which URL goes where | The menu |
| `middlewares/` | Login check, input validation, error handling | The bouncer and order checker |
| `controllers/` | Reads the request, calls services, sends the response | The waiter |
| `services/` | The real work: generating, scheduling, calling outside services | The chefs |
| `models/` | Shape of the data in the database | Pantry labels |
| `utils/` | Small shared helpers | Kitchen tools |
| `config/` | Environment variables and database connection | Opening-time setup |

## 3. Inside the frontend

| Folder | Job |
|---|---|
| `pages/` | One component per screen (home, course, lesson, planner) |
| `components/` | Reusable pieces (sidebar, forms, lesson blocks, spinner, error message) |
| `hooks/` | Reusable React logic |
| `context/` | State shared across the app |
| `utils/` | Helpers, such as the function that calls our API |

## 4. Flow: generating a course

```mermaid
sequenceDiagram
    actor S as Student
    participant F as Frontend
    participant B as Backend
    participant G as Gemini
    participant D as Database
    S->>F: types a topic, clicks Generate
    F->>B: send topic + access token
    B->>B: check token and topic
    B->>G: ask for a course outline as JSON
    G-->>B: outline
    B->>B: validate shape (3-6 modules, 3-5 lessons each)
    B->>D: save course, modules, lesson titles
    B-->>F: course
    F-->>S: shows the syllabus
```

If the AI's answer has the wrong shape, nothing is saved. The backend retries, and if it still fails the student sees a friendly error.

## 5. Flow: opening a lesson

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    participant D as Database
    participant G as Gemini
    F->>B: request lesson
    B->>B: check token and ownership
    B->>D: find lesson
    alt already written
        D-->>B: saved content
    else first time
        B->>G: ask for lesson content as JSON
        G-->>B: content
        B->>B: validate
        B->>D: save content
    end
    B-->>F: lesson
```

Lessons are written on first open, not all at once. The course appears quickly and AI quota is only spent on lessons that are read.

## 6. Flow: exam planner

```mermaid
flowchart LR
    A["Syllabus and material"] --> B["Gemini: list topics and sizes"]
    B --> C["Student rates confidence"]
    C --> D["Our scheduler code builds the timetable"]
    D --> E{"Fits the free time?"}
    E -- yes --> F[Show plan]
    E -- no --> G["Show the gap: Plan A or Plan B"]
```

The AI understands the material. Our own code does the scheduling, so results are repeatable and testable.

## 7. Known limits

- The free Render service sleeps when idle, so the first request after a break is slow. The frontend must show a clear loading state.
- Gemini and YouTube have free usage limits, so results are saved and reused.
