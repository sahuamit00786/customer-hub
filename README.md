# Unified Inbox — Facebook + Instagram

A unified messaging dashboard that fetches and displays conversations from **Facebook Messenger** and **Instagram Direct**, and lets you reply from one place.

## Tech Stack

- **Backend:** Node.js, Express, Axios, Socket.io
- **Frontend:** React, Vite, Tailwind CSS, Axios, Socket.io-client
- **API:** Meta Graph API v19.0

## Project Structure

```
unified inbox/
├── server/          # Express API
│   ├── index.js
│   ├── store.js
│   └── routes/
│       ├── webhook.js
│       ├── conversations.js
│       ├── messages.js
│       └── reply.js
├── client/          # React app
│   └── src/
│       ├── App.jsx
│       ├── components/
│       └── hooks/
└── README.md
```

## Prerequisites

- Node.js 18+
- A Meta Developer App with:
  - Facebook Page connected
  - Instagram Business account linked to the Page
  - `pages_messaging`, `instagram_manage_messages`, and related permissions
- Page Access Token with messaging permissions

## Environment Variables

Copy the example file and fill in your values:

```bash
cd server
copy .env.example .env   # Windows
# cp .env.example .env   # macOS/Linux
```

```env
PORT=5000
FB_PAGE_ID=your_facebook_page_id
FB_PAGE_ACCESS_TOKEN=your_facebook_page_access_token
INSTAGRAM_ACCOUNT_ID=your_instagram_account_id
WEBHOOK_VERIFY_TOKEN=any_random_string_you_choose
APP_SECRET=your_meta_app_secret
```

| Variable | Description |
|----------|-------------|
| `FB_PAGE_ID` | Your Facebook Page ID |
| `FB_PAGE_ACCESS_TOKEN` | Page access token (used for both FB and IG messaging) |
| `INSTAGRAM_ACCOUNT_ID` | Instagram Business account ID (reference only) |
| `WEBHOOK_VERIFY_TOKEN` | Random string you set in Meta webhook config |
| `APP_SECRET` | Meta App Secret (validates webhook signatures) |

Optional client variable (create `client/.env`):

```env
VITE_API_URL=http://localhost:5000
VITE_PAGE_ID=your_facebook_page_id
```

`VITE_PAGE_ID` helps the UI label sent vs received messages correctly.

## Install & Run

### 1. Backend

```bash
cd server
npm install
npm run dev
```

Server runs at **http://localhost:5000**

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

App runs at **http://localhost:3000**

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/webhook` | Meta webhook verification |
| POST | `/webhook` | Receive incoming messages |
| GET | `/api/conversations?platform=facebook\|instagram` | List conversations (omit `platform` for both) |
| GET | `/api/messages/:conversationId?platform=facebook\|instagram` | Messages in a thread |
| POST | `/api/reply` | Send a reply |
| GET | `/api/health` | Health check |

### Reply body

```json
{
  "platform": "facebook",
  "recipient_id": "USER_PSID",
  "message": "Hello!"
}
```

## Webhook Setup (Meta Dashboard)

1. Expose your local server with **ngrok**:
   ```bash
   ngrok http 5000
   ```
2. Copy the HTTPS URL (e.g. `https://abc123.ngrok.io`).
3. In [Meta for Developers](https://developers.facebook.com/) → Your App → **Webhooks**:
   - **Callback URL:** `https://abc123.ngrok.io/webhook`
   - **Verify Token:** same value as `WEBHOOK_VERIFY_TOKEN` in `.env`
   - Subscribe to your **Page** for `messages`, `messaging_postbacks`
   - Subscribe to **Instagram** for `messages`
4. Click **Verify and Save**.

Incoming messages are stored in memory and pushed to the frontend via Socket.io (`new_message` event).

## Testing with Postman

1. **Webhook verify:** `GET http://localhost:5000/webhook?hub.mode=subscribe&hub.verify_token=YOUR_TOKEN&hub.challenge=test123`
2. **Conversations:** `GET http://localhost:5000/api/conversations`
3. **Messages:** `GET http://localhost:5000/api/messages/{CONVERSATION_ID}?platform=facebook`
4. **Reply:** `POST http://localhost:5000/api/reply` with JSON body above

## Features

- Sidebar with All / Facebook / Instagram filters
- Platform badges and unread counts (from webhooks)
- Chat window with sent/received bubbles
- Reply box with send status
- Auto-refresh conversations every 30 seconds
- Real-time updates via Socket.io when webhooks fire

## Notes

- Instagram messaging uses the **Facebook Page ID** and **Page Access Token**, not a separate IG token.
- Webhook storage is in-memory; restart clears webhook-cached messages (Graph API data is always fetched live).
- For production, use a persistent database and HTTPS hosting instead of ngrok.

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `(#200) Requires extended permission` | Add `pages_messaging` / `instagram_manage_messages` in App Review |
| Instagram `(#100) … pages_read_engagement` | Add **`pages_read_engagement`** to your app (and grant it on the Page). Generate a **new Page access token** that includes this permission and update `INSTAGRAM_ACCESS_TOKEN` (or use one Page token with all required scopes). Listing IG conversations via `{PAGE_ID}/conversations?platform=instagram` needs this scope on the token. |
| Empty conversations | Ensure Page token is valid and test users have messaged the Page |
| Webhook not firing | Confirm ngrok URL, verify token, and Page subscription |
| CORS errors | Backend enables CORS; set `VITE_API_URL` to your server URL |
