# PulseWorks API

## Run locally

1. Start MongoDB.
2. From this directory, copy `.env.example` to `.env`. Generate a secret with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and replace the example `JWT_SECRET` value with it.
3. Install dependencies with `npm install`.
4. Start the API with `npm run dev`.
5. In `frontend`, start the Vite app with `npm run dev`.

The API stores registered users and their tasks in MongoDB. Passwords are hashed before storage, the login session uses an HTTP-only cookie, and task and AI routes require a valid session.

Set `GEMINI_API_KEY` in `.env` to a Google AI Studio API key to enable task summaries and task-detail Q&A. Gemini receives only the selected task's title, description, status, priority, and due date. The Google project associated with the key must have Gemini API access and billing enabled. `GEMINI_MODEL` can override the default model. `MONGODB_URI`, `CLIENT_ORIGIN`, and `PORT` can also be set in `.env`.

## Get a token in Postman

Send a `POST` request to `http://localhost:3000/api/auth/login` with **Body → raw → JSON**:

```json
{
  "email": "you@example.com",
  "password": "your-password"
}
```

The successful response includes the user and a `token`:

```json
{
  "user": {
    "id": "your-user-id",
    "email": "you@example.com"
  },
  "token": "your-jwt"
}
```

To call a protected route such as `GET http://localhost:3000/api/tasks`, add **Authorization → Bearer Token** and paste the `token` value. The login endpoint also sets the existing HTTP-only session cookie.
