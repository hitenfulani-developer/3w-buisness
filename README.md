# Social — Mini Social Post App

A small social feed inspired by the **Social** page of the TaskPlanet app. Users can sign up, log in, post text and/or images, scroll a public feed, and like or comment on any post. Likes and comments update instantly.

| Part | Tech | Folder | Hosting |
|------|------|--------|---------|
| Frontend | React 19 + Vite, React Router, Axios, plain CSS, react-icons | [`frontend/`](frontend) | Vercel |
| Backend | Node.js + Express, JWT auth, Multer | [`backend/`](backend) | Render |
| Database | MongoDB + Mongoose (2 collections: `users`, `posts`) | — | MongoDB Atlas |

**Live demo:** https://3w-buisness.vercel.app · **API:** https://threew-buisness.onrender.com/api/health

> The backend runs on Render's free tier and sleeps when idle, so the first request may take ~50 s to wake it up.

---

## Features

- **Accounts**: sign up / log in with email (or username) and password. Passwords are hashed with bcrypt; sessions use JWT.
- **Create posts**: text, image, or both. Neither is required on its own, but a post can't be empty. Images are resized in the browser before upload (a 5 MB phone photo becomes about 300 KB). Includes an emoji picker.
- **Public feed**: every user's posts, showing name, username, time, content, like count and comment count.
- **Likes**: optimistic toggle with a heart animation (double-tap an image to like it). A "Liked by …" row opens the full list of usernames.
- **Comments**: inline thread with instant (optimistic) add and delete, and a preview of the latest comments on each card.
- **Filters**: All Posts · My Posts · Most Liked · Most Commented, plus search by text or username.
- **Infinite scroll** with cursor pagination, loading skeletons, and empty and error states.
- **Dark and light themes**, a mobile bottom nav and FAB, and a responsive desktop layout.

## How it works

### Database (only two collections)

```
users  { username (unique, case-insensitive), name, email (unique), password (hashed), timestamps }

posts  { author → users._id, authorUsername, authorName, text, image { data: Buffer, contentType },
         likes:    [{ user, username, createdAt }],
         comments: [{ _id, user, username, text, createdAt }],
         likesCount, commentsCount, timestamps }
```

- Likes and comments are **embedded** in the post, and each stores the **username** of the person who liked or commented, as the task requires.
- `likesCount` and `commentsCount` are updated **atomically** in the same write as the array (`$push`/`$pull` + `$inc`). The like filter `likes.user != me` makes liking idempotent, so double-clicks can't double-count.
- Image bytes live in the post document but are **excluded from feed queries**. They're served from `GET /api/posts/:id/image` with a one-year immutable cache header, so the feed JSON stays small.

### Efficient pagination

The feed uses **keyset (cursor) pagination** instead of `skip/limit`:

1. Sort by `(field desc, _id desc)`, where `field` is `createdAt`, `likesCount` or `commentsCount`. Each sort has a matching compound index.
2. Each page returns an opaque `nextCursor` that encodes the last item's `{ value, _id }`.
3. The next page queries `field < value OR (field == value AND _id < id)`, so it reads straight from the index.

This stays fast however deep you scroll and never shows duplicates when new posts arrive. On the frontend, an `IntersectionObserver` fetches the next page about 600px before you reach the bottom.

### API

| Method | Endpoint | Auth | Description |
|-------|----------|------|-------------|
| POST | `/api/auth/signup` | – | `{ username, email, password, name? }` → `{ token, user }` |
| POST | `/api/auth/login` | – | `{ email (or username), password }` → `{ token, user }` |
| GET | `/api/auth/me` | ✔ | Current user |
| GET | `/api/posts?sort=latest\|likes\|comments&author=&q=&cursor=&limit=` | optional | Feed page → `{ posts, nextCursor }` |
| POST | `/api/posts` | ✔ | multipart: `text?`, `image?` |
| DELETE | `/api/posts/:id` | ✔ | Delete your own post |
| GET | `/api/posts/:id/image` | – | Image bytes (cached) |
| POST / DELETE | `/api/posts/:id/like` | ✔ | Like / unlike (idempotent) |
| GET | `/api/posts/:id/likes` | – | Usernames who liked |
| GET / POST | `/api/posts/:id/comments` | GET – / POST ✔ | List / add comment |
| DELETE | `/api/posts/:id/comments/:commentId` | ✔ | Delete your own comment |

Also included: Helmet, CORS allow-list, gzip compression, rate limiting on auth routes, centralised error handling, and input validation.

### Project structure

```
backend/
  src/
    config/      env + db connection
    models/      User.js, Post.js
    routes/      auth.js, posts.js
    middleware/  auth (JWT), upload (multer), error handler
    utils/       cursor pagination, token, async handler
    app.js       express app
    server.js    entry point
frontend/
  src/
    api/         axios client + endpoint wrappers
    context/     Auth, Theme, Toast providers
    hooks/       useFeed (pagination state), useInfiniteScroll, useDebounce
    components/  Header, CreatePost, PostCard, CommentSection, LikesModal, FeedTabs, ...
    pages/       Feed, Login, Signup
    styles/      index.css (design tokens, dark/light)
```

---

## Run locally

Requirements: Node 18+ and a MongoDB connection string (local, or a free Atlas cluster).

```bash
# 1. Backend
cd backend
cp .env.example .env      # set MONGO_URI and JWT_SECRET
npm install
npm run dev               # http://localhost:5000

# 2. Frontend (new terminal)
cd frontend
cp .env.example .env      # VITE_API_URL=http://localhost:5000
npm install
npm run dev               # http://localhost:5173
```

## Deploy

### 1. MongoDB Atlas
1. Create a free **M0** cluster at <https://cloud.mongodb.com>.
2. **Database Access** → add a database user with a password.
3. **Network Access** → add `0.0.0.0/0`, because Render's IPs are dynamic.
4. **Connect → Drivers** → copy the URI, insert the password, and add a DB name, e.g.
   `mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/social?retryWrites=true&w=majority`

### 2. Backend on Render
1. **New + → Web Service** → connect this GitHub repo.
2. Root Directory: `backend` · Build: `npm install` · Start: `npm start` · Instance: Free.
3. Environment variables:
   - `MONGO_URI`: the Atlas URI
   - `JWT_SECRET`: any long random string
   - `CLIENT_ORIGIN`: your Vercel URL (set it after step 3; use `*` until then)
   - `NODE_ENV`: `production`
4. Deploy, then open `https://<service>.onrender.com/api/health`. It should return `{"status":"ok"}`.

(Alternatively: **New + → Blueprint** uses the included [`render.yaml`](render.yaml).)

### 3. Frontend on Vercel
1. **Add New → Project** → import the repo.
2. Root Directory: `frontend` (Vite is auto-detected).
3. Environment variable: `VITE_API_URL=https://<service>.onrender.com` (no trailing slash).
4. Deploy. `vercel.json` already rewrites all routes to `index.html` for client-side routing.
5. Back on Render, set `CLIENT_ORIGIN` to the Vercel URL and redeploy.

> Render's free tier sleeps after 15 minutes of inactivity, so the first request can take about 50 seconds. The app shows a friendly message if that happens.
