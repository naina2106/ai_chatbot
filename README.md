# Nova AI — Real-Time AI Chatbot

A full-stack, real-time AI chatbot built with **Next.js**, **Tailwind CSS**, **Node.js**, **Express.js**, **Socket.io**, and **MongoDB (Mongoose)** — complete with JWT authentication, streaming responses, persistent chat history, user personalization, response ratings, caching, rate limiting, and an Admin Analytics dashboard.

> Runs **immediately out of the box** without external API keys or a local MongoDB installation thanks to an automatic **in-memory fallback store** and **smart Demo AI provider** — and switches seamlessly to **MongoDB / Atlas** and **OpenAI / Gemini / Anthropic** as soon as you set the environment variables.

---

## Architecture

```text
/ai chatbot
├── frontend/                   # Next.js (Pages Router) + Tailwind CSS
│   ├── pages/
│   │   ├── _app.js             # Auth, Theme & Socket provider
│   │   ├── _document.js        # Google Fonts & zero-flash theme script
│   │   ├── index.js            # Main real-time chat workspace
│   │   ├── auth.js             # Sign up / Log in (with demo quick-fill)
│   │   ├── settings.js         # Chatbot name, persona, theme & behavior
│   │   └── admin.js            # Admin analytics & cache management
│   ├── components/
│   │   ├── Layout.js           # Top navigation bar, WS status & theme toggle
│   │   ├── Sidebar.js          # History list, search, filter, rename, delete
│   │   ├── ChatWindow.js       # Starter prompts, typing & stream display
│   │   ├── MessageBubble.js    # Markdown/code blocks, copy, 👍/👎 ratings
│   │   ├── ChatInput.js        # Auto-growing input & category mode selector
│   │   └── AdminCharts.js      # Daily volume & category distribution charts
│   ├── services/
│   │   ├── api.js              # REST API wrapper with JWT & timeouts
│   │   └── socket.js           # Socket.io singleton client
│   ├── styles/globals.css      # Tailwind base styles & markdown typography
│   └── utils/                  # Auth context, constants, date formatters
│
└── backend/                    # Node.js + Express.js + Socket.io + Mongoose
    ├── src/
    │   ├── config/             # env.js, db.js (MongoDB + memory fallback)
    │   ├── models/             # User, Conversation, Message, AnalyticsEvent
    │   ├── services/           # store.js, aiService.js, cacheService.js
    │   ├── middleware/         # JWT auth, Zod validation, rateLimit, errors
    │   ├── controllers/        # auth, chat, user, admin
    │   ├── routes/             # Express routers
    │   ├── socket/             # Real-time Socket.io event handlers
    │   ├── app.js              # Express app factory
    │   └── server.js           # HTTP + Socket.io server entry point
    └── test/api.test.js        # End-to-end automated API test suite
```

---

## Quick Start

### 1. Start the Backend (`http://localhost:5000`)

```bash
cd backend
npm install
cp .env.example .env   # already pre-created for instant demo mode
npm run dev
```

### 2. Start the Frontend (`http://localhost:3000`)

```bash
cd frontend
npm install
cp .env.example .env.local   # already pre-created
npm run dev
```

### 3. Sign In with Demo Accounts

| Role | Email | Password |
| :--- | :--- | :--- |
| **Demo User** | `demo@chatbot.dev` | `Demo123!` |
| **Demo Admin** | `admin@chatbot.dev` | `Admin123!` |

*(You can also register a brand-new account from `/auth`.)*

---

## Environment Configuration

### Backend (`backend/.env`)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | Backend server port | `5000` |
| `FRONTEND_URL` | Allowed CORS origin(s), comma-separated | `http://localhost:3000` |
| `JWT_SECRET` | Secret for signing JWTs | change in production |
| `MONGODB_URI` | MongoDB / Atlas connection string | blank (uses memory store) |
| `USE_IN_MEMORY_FALLBACK` | Fall back to in-memory store if MongoDB is unavailable | `true` |
| `AI_PROVIDER` | `auto`, `openai`, `gemini`, `anthropic`, or `mock` | `auto` |
| `OPENAI_API_KEY` | Enables OpenAI GPT (`OPENAI_MODEL`, default `gpt-4o-mini`) | — |
| `GEMINI_API_KEY` | Enables Google Gemini (`GEMINI_MODEL`, default `gemini-2.0-flash`) | — |
| `ANTHROPIC_API_KEY` | Enables Anthropic Claude (`ANTHROPIC_MODEL`) | — |
| `CACHE_TTL_MS` | TTL for cached repeated prompts | `300000` (5 min) |

### Frontend (`frontend/.env.local`)

| Variable | Description | Default |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Backend REST API base URL | `http://localhost:5000` |
| `NEXT_PUBLIC_SOCKET_URL` | Backend Socket.io server URL | `http://localhost:5000` |

---

## REST API Reference

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health, DB mode, AI provider, cache stats |
| `POST` | `/api/auth/register` | Public | Register a new user and return JWT |
| `POST` | `/api/auth/login` | Public | Authenticate user and return JWT |
| `GET` | `/api/auth/me` | JWT | Fetch authenticated user profile & preferences |
| `GET` | `/api/chat/conversations` | JWT | List conversations (supports `?category=&search=`) |
| `POST` | `/api/chat/conversations` | JWT | Create a new conversation |
| `GET` | `/api/chat/conversations/:id` | JWT | Get conversation metadata and message history |
| `PATCH` | `/api/chat/conversations/:id` | JWT | Rename, re-categorize, or archive a conversation |
| `DELETE` | `/api/chat/conversations/:id` | JWT | Delete a conversation and all its messages |
| `POST` | `/api/chat/conversations/:id/messages` | JWT | Send message and receive AI response (with caching) |
| `PATCH` | `/api/chat/messages/:messageId/feedback` | JWT | Rate an assistant message (`up`, `down`, optional note) |
| `GET` | `/api/user/preferences` | JWT | Get personalization settings |
| `PATCH` | `/api/user/preferences` | JWT | Update chatbot name, persona, theme, defaults |
| `GET` | `/api/admin/analytics` | Admin | KPIs, 7-day volume, category breakdown, users, feedback |
| `POST` | `/api/admin/cache/clear` | Admin | Flush server response cache |

---

## Socket.io Real-Time Events

Authenticate via `handshake.auth.token` (JWT):

- **Client → Server**
  - `chat:join` `{ conversationId }`
  - `chat:leave` `{ conversationId }`
  - `chat:send` `{ conversationId, content, category }` (supports ack callback)
  - `chat:feedback` `{ messageId, rating, feedback }`
- **Server → Client**
  - `chat:user_message` — newly persisted user message
  - `chat:typing` — `{ conversationId, isTyping }`
  - `chat:stream_chunk` — live streamed assistant response chunk
  - `chat:assistant_message` — final persisted assistant message with latency & cache metadata
  - `chat:message_updated` — updated rating/feedback
  - `chat:error` — graceful error payload

*(If Socket.io disconnects, the frontend automatically falls back to the REST endpoint.)*

---

## Testing

```bash
cd backend
npm test
```

```bash
cd frontend
npm run build
```

---

## Deployment Guide

1. **Database — MongoDB Atlas:** Create a free M0 cluster, copy the connection string into `MONGODB_URI`, and set `USE_IN_MEMORY_FALLBACK=false` in production.
2. **Backend — Render / Railway:** Deploy the `backend/` folder with `npm start`, set `PORT`, `JWT_SECRET`, `FRONTEND_URL`, `MONGODB_URI`, and your AI API key (`OPENAI_API_KEY`, `GEMINI_API_KEY`, or `ANTHROPIC_API_KEY`).
3. **Frontend — Vercel:** Import the repository with Root Directory set to `frontend`, add `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` pointing to your deployed backend, and deploy.

---

## Future Enhancements

- Multilingual auto-translation for inputs and responses
- Voice interaction (Web Speech API / Whisper speech-to-text & text-to-speech)
- Google Calendar & Slack integrations via tool calling
- Document upload & RAG (retrieval-augmented generation) over custom knowledge bases
