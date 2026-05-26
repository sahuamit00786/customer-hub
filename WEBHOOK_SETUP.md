# Webhook + ngrok Setup

## One callback for Messenger and Instagram?

**Yes.** Use the **same** HTTPS callback URL and the **same** verify token for:

- **Facebook Page / Messenger** — Page subscription webhooks (field: `messages`, etc.)
- **Instagram** — Instagram subscription webhooks (field: `messages`)

Messenger is **not** a separate product from “Facebook” here: it is **Page messaging**, and Meta delivers those events to your Page webhook. Instagram Direct events can use the **identical** endpoint; this app’s `POST /webhook` already handles both `object: page` and `object: instagram`.

**You only need a second URL if** you intentionally run a different server or path (not required for this project).

### Print your current ngrok webhook URL (PowerShell)

With `ngrok http 5000` running:

```powershell
cd "c:\Users\sahua\Downloads\unified inbox"
.\scripts\print-ngrok-webhook.ps1
```

Use the printed `https://....../webhook` everywhere Meta asks for a callback URL.

---

## 1. ngrok authtoken (one-time)

ngrok is installed but needs your free account token:

1. Sign up: https://dashboard.ngrok.com/signup
2. Copy authtoken: https://dashboard.ngrok.com/get-started/your-authtoken
3. Run in PowerShell:

```powershell
cd "c:\Users\sahua\Downloads\unified inbox"
.\scripts\setup-ngrok.ps1 -Authtoken "YOUR_NGROK_AUTHTOKEN"
```

## 2. Start server + tunnel

**Terminal 1 — backend:**
```powershell
cd "c:\Users\sahua\Downloads\unified inbox\server"
npm run dev
```

**Terminal 2 — ngrok:**
```powershell
ngrok http 5000
```

Copy the **Forwarding** HTTPS URL from ngrok output, or run `.\scripts\print-ngrok-webhook.ps1` (URL changes each time you restart ngrok unless you use a reserved domain).

## 3. Meta Developer Dashboard (do this in the browser — we cannot log in for you)

### A. Page (Messenger)

1. Open https://developers.facebook.com/ → your app.
2. **Webhooks** (or **Messenger** → **Settings** → Webhooks, depending on layout).
3. **Callback URL:** `https://YOUR-NGROK-HOST/webhook`
4. **Verify token:** exactly the same as `WEBHOOK_VERIFY_TOKEN` in `server/.env` (e.g. `unified_inbox_verify_2026`).
5. **Verify and Save**.
6. **Subscribe** object **page** / link your **Page** `170546546347121`, then subscribe to at least:
   - `messages`
   - `messaging_postbacks` (optional but useful)

### B. Instagram (same URL)

1. In the same app go to **Instagram** → **Webhooks** (or **Webhooks** and add/subscribe **instagram**).
2. **Same Callback URL:** `https://YOUR-NGROK-HOST/webhook`
3. **Same Verify token:** as in `server/.env`
4. **Verify and Save** if prompted.
5. Subscribe field **`messages`** for Instagram.

### C. Optional: App Secret (`APP_SECRET`)

If you set `APP_SECRET` in `server/.env` to your Meta **App Secret**, the server will validate `X-Hub-Signature-256` on POST. If `APP_SECRET` is empty, signature checks are skipped (easier for first tests; less strict).

## 4. Test webhook verify locally

```
GET https://YOUR-NGROK-URL/webhook?hub.mode=subscribe&hub.verify_token=unified_inbox_verify_2026&hub.challenge=test123
```

Should return: `test123`

## Your configured values

| Setting | Value |
|---------|--------|
| Page ID | `170546546347121` |
| Webhook verify token | `unified_inbox_verify_2026` |
| Messenger token | `FB_PAGE_ACCESS_TOKEN` in `.env` |
| Instagram token | `INSTAGRAM_ACCESS_TOKEN` in `.env` |
