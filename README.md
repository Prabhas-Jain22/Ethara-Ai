# Project Tracker App

A full-stack project management app with role-based access control, REST APIs, authentication, project and task management, and a React dashboard.

## Features

- Signup / Login with JWT authentication
- Admin / Member roles per project
- Project creation and team membership management
- Task creation, assignment, status updates, and overdue tracking
- Dashboard summary and project detail view
- REST API built with Express + Prisma
- React frontend served by Express

## Local setup

1. Copy `.env.example` to `.env` and update the values.
2. Install dependencies:
   - `npm install`
   - `npm install --prefix client`
3. Generate Prisma client and migrate:
   - `npx prisma generate`
   - `npx prisma db push`
4. Build the frontend:
   - `npm run build`
5. Start the server:
   - `npm start`

## Development

Run both backend and frontend locally:

```bash
npm install
npm install --prefix client
npm run dev
```

## Deployment

This repo is prepared for Railway deployment. The app uses a `Procfile` and `railway.json`.

Set the environment variables on Railway:
- `DATABASE_URL`
- `JWT_SECRET`
- `PORT`

## API Endpoints

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/projects`
- `POST /api/projects`
- `GET /api/projects/:id`
- `PUT /api/projects/:id`
- `POST /api/projects/:id/members`
- `GET /api/projects/:id/members`
- `POST /api/projects/:id/tasks`
- `GET /api/projects/:id/tasks`
- `PUT /api/projects/:id/tasks/:taskId`
- `GET /api/dashboard`
