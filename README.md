# 💬 Real-Time Chat App

A cross-platform real-time chat application built with **React Native (Expo)** and a
**Node.js + Socket.io** backend. Users join with a username and exchange messages instantly,
with live typing indicators, an online-user count, and timestamps.

> **Live backend:** https://realtime-chat-app-foym.onrender.com/health
> **Repo:** https://github.com/AshrafAhmed9/realtime-chat-app

---

## ✨ Features

| Requirement | Status |
|---|---|
| Real-time messaging (send & receive) | ✅ Socket.io websockets |
| Node.js backend | ✅ Express + Socket.io |
| Mobile app | ✅ React Native (Expo), installable APK |
| **Bonus:** user login (dummy) | ✅ Username-based join |
| **Bonus:** message timestamps | ✅ Local time on every message |
| Typing indicator | ✅ "X is typing…" |
| Online-user count | ✅ Live header count |
| Join / leave system messages | ✅ |
| Own vs. other message styling | ✅ Chat bubbles |
| Network-drop resilience | ✅ Auto re-join on reconnect + status banner |
| Input validation (server-side) | ✅ Trims, rejects empty, caps length |

---

## 🏗 Architecture

```
┌─────────────────────┐        websocket        ┌──────────────────────────┐
│  React Native app    │  ◀───────────────────▶  │  Node.js + Socket.io      │
│  (Expo / Expo Go)    │      (Socket.io)        │  server (Express)         │
│                      │                         │                           │
│  • Login screen      │                         │  • join / message events  │
│  • Chat screen       │                         │  • typing indicators      │
│  • Connection banner │                         │  • in-memory history (100)│
└─────────────────────┘                         │  • server-side validation │
                                                 └──────────────────────────┘
                                                   deployed on Render (free)
```

- **Transport:** Socket.io for true bidirectional real-time messaging (chosen over REST polling
  for lower latency and simpler event handling).
- **State:** last 100 messages held in memory on the server (see *Trade-offs* below).
- **Client structure:** `src/config.js` (server URL), `src/socket.js` (single socket instance),
  and `App.js` (login + chat screens).

---

## 📱 Screenshots

<!-- TODO: add 2–3 screenshots. Put images in a /screenshots folder and link them here. -->
| Login | Chat | Two devices |
|---|---|---|
| _(screenshot)_ | _(screenshot)_ | _(screenshot)_ |

<!-- Optional: a short demo video / Loom link -->
**Demo video:** _(add Loom or screen-recording link)_

---

## 🚀 Run Locally

### 1. Backend
```bash
cd server
npm install
npm run dev        # starts on http://localhost:3000
```
Check it: open `http://localhost:3000/health` → `{"ok":true}`.

### 2. Mobile app
```bash
cd mobile
npm install
npx expo start
```
- Set the server URL in `mobile/src/config.js`:
  - **Phone on your Wi-Fi:** use your PC's LAN IP, e.g. `http://192.168.x.x:3000`
  - **Anywhere:** use the hosted URL `https://realtime-chat-app-foym.onrender.com`
- Scan the QR code with **Expo Go** (Android) or the **Camera app** (iOS).

---

## 📦 Install the APK
Download the prebuilt APK from the release / Google Drive folder and install it on any Android
device (enable "Install from unknown sources"). It connects to the hosted backend, so no local
setup is needed.

---

## 🧠 Design Decisions & Trade-offs

**Chosen deliberately for simplicity (the brief asked to "keep it simple and clean"):**
- **In-memory message store** instead of a database — appropriate for a demo; keeps the server
  dependency-free. Swapping in a DB (Postgres/Mongo/`lowdb`) would be the first production step.
- **Username-based dummy login** instead of full auth — the assignment specified a dummy login.

**Handled beyond the minimum (production-minded details):**
- **Server-side input validation** — messages are trimmed, empties rejected, and length capped
  (500 chars) so the client can never be trusted.
- **Reconnect resilience** — the client re-emits `join` on socket reconnect and shows a live
  connection banner, so a dropped network (or Render's free-tier cold start) recovers gracefully.

**Consciously *not* built** (would be over-engineering for a take-home): real JWT auth, message
persistence/DB, edit/delete, push notifications, and a navigation library.

---

## 🛠 Tech Stack
- **Frontend:** React Native, Expo (SDK 54), socket.io-client
- **Backend:** Node.js, Express, Socket.io
- **Hosting:** Render (backend), EAS Build (APK)

---

## ⚠️ Note on the hosted backend
The backend runs on Render's **free tier**, which sleeps after ~15 min of inactivity. The first
request after idle may take ~30–50 seconds to wake the server (the app's connection banner shows
"reconnecting" during this). Subsequent messages are instant.
