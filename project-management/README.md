# Project Management System

Developed by: Navneet  
GitHub: [NavneetSingh-98](https://github.com/NavneetSingh-98)

Copyright (c) 2026 Navneet. All rights reserved.  
Unauthorized copying, redistribution or commercial use is prohibited.

A team project management app with workspaces, projects and tasks, AI assistance and live updates.

**Stack:** React, Redux, Tailwind CSS, Spring Boot (Java 21), MongoDB, Google Gemini API.

## Features

- Workspaces, projects, tasks, team invites and task comments
- Kanban board with drag and drop
- Task list filters, calendar and analytics
- Task file attachments (MongoDB GridFS)
- Live updates across browsers (Server-Sent Events)
- Email notifications
- Profile and workspace images
- Light and dark themes, responsive layout

### AI features (Google Gemini)

| Where | What it does |
|---|---|
| New Project | Suggests a name, description, priority and starting tasks from an idea |
| Project page | Generates tasks from a goal, which you can add to the project |
| New Task | Fills in the description, type and priority from a title |
| Analytics | Summarizes progress, risks and next steps |
| Task Details | Summarizes the discussion and lists pending actions |

AI requests are limited to 10 per minute per user. The text used for each request (such as task titles or comments) is sent to Google Gemini.

## Run with Docker

```bash
cp .env.example .env      # set JWT_SECRET and GEMINI_API_KEY
docker compose up --build
```

- App: http://localhost:5173
- Test inbox (all emails): http://localhost:8025
- API: http://localhost:8080/api/health

Then check the API end to end: `cd frontend && npm run smoke`

## Run without Docker

Needs JDK 21, Maven 3.9+, Node 20.19+ or 22.12+, and MongoDB (local on port 27017, or Atlas).

Run each line in its own terminal:

```bash
cd backend && mvn spring-boot:run
cd frontend && npm install && npm run dev
```

The backend reads `.env` from the project folder (write values without quotes).
Without a mail server the app still works, except invitations, which show an error.
The invitation email design is in `backend/src/main/java/com/pm/service/InviteEmail.java`.
For a local test inbox: `docker run -p 1025:1025 -p 8025:8025 axllent/mailpit`

## Environment variables

| Name | Purpose |
|---|---|
| `JWT_SECRET` | Signs login tokens (use a strong value) |
| `MONGODB_URI` | MongoDB connection string |
| `GEMINI_API_KEY` | Required. Key from [Google AI Studio](https://aistudio.google.com/apikey) |
| `GEMINI_MODEL` | Optional. Default: `gemini-3.5-flash-lite` |
| `BREVO_API_KEY` | Optional. Sends email through Brevo |
| `MAIL_FROM` | Verified sender address |

Keep keys on the backend only, and never commit `.env`.

## MongoDB Atlas

1. Create a cluster at https://cloud.mongodb.com.
2. **Database Access:** add a database user.
3. **Network Access:** add the IP address of the machine running the backend.
4. **Connect > Drivers:** copy the connection string and set it as `MONGODB_URI`,
   with `/project_management` before the `?`. Encode special characters in the password
   (`@` becomes `%40`, `#` becomes `%23`).

## Brevo (optional)

1. Create a Brevo account and verify a sender under **Senders, domains**.
2. Create an API key under **SMTP & API > API Keys** (the API key, not the SMTP key).
3. Set `BREVO_API_KEY` and `MAIL_FROM` (the verified sender) in `.env` or in your host's environment variables.

With `BREVO_API_KEY` set, email goes through Brevo over HTTPS. Without it, the SMTP settings are used.
A free address such as @gmail.com as sender may be replaced or land in spam; use your own authenticated domain for reliable delivery.

## Emails sent

Welcome, password reset, password changed, workspace invite, invite accepted,
added to project, task assigned, new comment, due-date reminder (daily at 09:00).

## Files and images

- **Profile photo:** click your picture in the top bar.
- **Workspace image:** add it when creating a workspace, or later under **Settings** (admins only).
- Images: PNG, JPG, GIF or WEBP, up to 2 MB, stored in MongoDB. Anyone who has an image's random link can view it.
- **Task attachments:** open a task to upload, download or delete files, up to 5 MB each. Access requires login and permission to view the task's comments.

## Permissions

| Action | Who |
|---|---|
| See projects and tasks | Any workspace member |
| Create project, invite, manage members | Workspace admin |
| Edit/delete project, create/edit/delete tasks | Project lead or admin |
| Change task status | Assignee, lead or admin |
| Comment | Project member or admin |
| Delete workspace | Workspace admin |

## API

All routes start with `/api`. Send `Authorization: Bearer <token>` except where marked public.

| Method | Path |
|---|---|
| POST | `/auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password` (public) |
| POST, GET | `/auth/logout`, `/auth/me` |
| POST, DELETE | `/auth/me/image`, `/workspaces/{id}/image` |
| GET | `/images/{id}` (public) |
| GET, POST | `/workspaces` |
| PUT, DELETE | `/workspaces/{id}` |
| POST | `/workspaces/{id}/invites`, `/invites/accept` |
| PUT, DELETE | `/workspaces/{id}/members/{userId}` |
| POST | `/workspaces/{id}/projects` |
| PUT, DELETE | `/projects/{id}` |
| POST | `/projects/{id}/members`, `/projects/{id}/tasks` |
| PATCH | `/tasks/{id}` |
| POST | `/tasks/delete` |
| GET, POST | `/tasks/{id}/comments` |
| GET, POST | `/tasks/{taskId}/attachments` |
| GET, DELETE | `/tasks/{taskId}/attachments/{fileId}` |
| POST | `/ai/project`, `/ai/tasks`, `/ai/task`, `/ai/summary`, `/ai/discussion` |
| GET | `/events` (live updates) |

Logout ends the user's sessions on all devices.

## Current limitations

- Live updates and AI rate limits are held in memory, so they work for a single backend server.
- New accounts are not email-verified (invitations are, because they are accepted through an emailed link).

## Before putting it online

Serve it over HTTPS, set a strong `JWT_SECRET`, add rate limiting on the login and
password-reset routes, and put a password on MongoDB.
