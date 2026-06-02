# Anywhere Notes

A minimal, fast notes app with email login, JWT sessions, auto-save, and Netlify Blobs storage. Built for [notes.uft1.com](https://notes.uft1.com) (deploy target).

## Stack

- **Frontend:** Vue 3, Vite, Vue Router, Tailwind CSS
- **Backend:** Netlify Functions
- **Storage:** Netlify Blobs
- **Auth:** Email + password, bcrypt, JWT

## Local development

```bash
npm install
cp .env.example .env   # set JWT_SECRET for local API
npm run dev:netlify    # Vite + Functions + Blobs on http://localhost:8888
```

`netlify dev` proxies the Vite app and runs API routes at `/api/*`.

## Deploy to Netlify

1. Push this repo to GitHub.
2. **Add new site** → Import from Git.
3. Build settings (from `netlify.toml`): build `npm run build`, publish `dist`.
4. **Environment variable:** `JWT_SECRET` = long random string.
5. Enable **Netlify Blobs** for the site (included on paid plans; available on free tier with limits).
6. Optional: set custom domain `notes.uft1.com`.

## API

| Method | Path | Auth |
|--------|------|------|
| POST | `/api/register` | — |
| POST | `/api/login` | — |
| GET | `/api/me` | JWT |
| GET | `/api/notes` | JWT |
| POST | `/api/notes` | JWT |
| GET | `/api/notes/:id` | JWT |
| PUT | `/api/notes/:id` | JWT |
| DELETE | `/api/notes/:id` | JWT |

## Project layout

```
src/                 Vue app (views, components, composables)
netlify/functions/   API handler + lib (auth, users, notes, blobs)
```

Structured for future client-side encryption, sharing, markdown, and offline support.

## License

MIT
