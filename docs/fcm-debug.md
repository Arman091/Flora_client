# FCM Push Notification Architecture

## Table of Contents

1. [Conceptual Overview](#conceptual-overview)
2. [Architecture Diagram](#architecture-diagram)
3. [File Responsibilities](#file-responsibilities)
4. [Token Lifecycle](#token-lifecycle)
5. [Notification Scenarios](#notification-scenarios)
6. [Data Flow Walkthrough](#data-flow-walkthrough)
7. [Known Issues & Gaps](#known-issues--gaps)
8. [Interview Prep](#interview-prep)

---

## Conceptual Overview

Push notifications let your app receive messages from the server even when the browser tab is closed. The flow is:

1. **Firebase Cloud Messaging (FCM)** is the delivery layer — Google's infrastructure pushes messages to the browser.
2. **Service Worker** (`firebase-messaging-sw.js`) runs in the background and handles messages when the page is not visible.
3. **FCM Token** — a unique device/browser identifier. The backend uses this token to target a notification to this specific user.
4. **Two states:**
   - **Foreground** — user is on our site. The React code handles the message (shows a native notification + in-app banner).
   - **Background** — user is on another tab/site. The service worker handles it and shows a native notification.

```
  ┌──────────────┐      POST /push        ┌──────────────┐
  │   Backend    │ ──────────────────────► │     FCM      │
  │  (Node API)  │                         │ (Google)     │
  └──────────────┘                         └──────┬───────┘
                                                  │
                    ┌─────────────────────────────┤
                    │                             │
            ┌───────▼───────┐             ┌───────▼───────┐
            │  SW (bg)       │             │  React (fg)   │
            │  shows native  │             │  onMessage()  │
            │  notification  │             │  handler      │
            └───────────────┘             └───────────────┘
```

---

## Architecture Diagram

```
src/index.js
    │
    ├── <Provider store={store}>          (Redux)
    ├── <AuthProvider>                     (login/logout state + localStorage)
    ├── <BrowserRouter>
    │
    └── <App>
         │
         ├── <FcmProvider>                 (calls useFcmToken, exposes via context)
         │    │
         │    └── useFcmToken()            (core hook: permission + token + listener)
         │         │
         │         ├── firebase.js          (Firebase init, fetchFCMToken)
         │         │    │
         │         │    └── getToken(messaging, { vapidKey, swReg })
         │         │
         │         ├── onMessage(messaging, handler)   ← foreground
         │         │
         │         └── returns { token, permissionStatus, latestNotification }
         │
         ├── <DataProvider>
         │
         ├── <Header />
         │
         └── <Routes>
              ├── /              → Home
              ├── /product/:id   → ProductDetail
              └── /cart          → Cart

public/firebase-messaging-sw.js    ← runs independently in SW scope
    ├── onBackgroundMessage(payload) → showNotification()
    └── notificationclick → open/focus window with URL
```

---

## File Responsibilities

| File | Role |
|---|---|
| `src/firebase/firebase.js` | Initializes Firebase app (singleton), provides `messaging()` async factory (returns null if unsupported), and `fetchFCMToken()` which registers the SW and calls `getToken()` with VAPID key |
| `src/firebase/useFcmToken.js` | React hook that orchestrates the full FCM lifecycle: requests permission, fetches token (with 3 retries), sets up `onMessage` foreground listener, returns reactive state |
| `src/context/FcmProvider.jsx` | React context that wraps the app and exposes `{ token, notificationPermissionStatus }` via `useFcm()` hook |
| `public/firebase-messaging-sw.js` | Service worker — receives background push events, displays native notification, handles click-to-navigate |
| `src/service/profile.js` | API layer: `signUp()` and `login()` POST to the backend |
| `src/components/login/SignupPage.jsx` | Signup form — reads `token` from `useFcm()` and sends it as `deviceToken` in the payload |
| `src/components/login/Login.jsx` | Login dialog — does NOT send the FCM token (gap) |
| `src/context/AuthProvider.jsx` | Auth state management with `login()`, `logout()`, persists `authUser`, `accessToken`, `refreshToken` in localStorage |

---

## Token Lifecycle

```
┌─────────────────────────────────────────────────────────────┐
│                    FCM TOKEN LIFECYCLE                       │
├─────────────┬───────────────────────────────────────────────┤
│  Event      │  Action                                        │
├─────────────┼───────────────────────────────────────────────┤
│  Signup     │  POST /signup { ..., deviceToken } ← ✅ sent  │
│  Login      │  NOT sent in login request              ← ❌  │
│  Refresh    │  No periodic re-fetch                    ← ❌  │
│  Logout     │  No DELETE /remove-device-token call     ← ❌  │
│  Reinstall  │  New token fetched on next mount         ← ✅  │
└─────────────┴───────────────────────────────────────────────┘
```

### How the token is obtained

1. `useFcmToken` mounts → calls `loadToken()`
2. Checks `Notification.permission`:
   - `"granted"` → calls `fetchFCMToken()` directly
   - `"default"` → calls `Notification.requestPermission()`, then fetches token if granted
   - `"denied"` → stops, sets `permissionStatus = "denied"`
3. `fetchFCMToken()`:
   - Registers SW: `navigator.serviceWorker.register('/firebase-messaging-sw.js')`
   - Calls `getToken(fcmMessaging, { serviceWorkerRegistration, vapidKey })`
4. Retries up to 3 times if token is null
5. Stores in React state: `setToken(newToken)` → re-renders consumers via context

---

## Notification Scenarios

### Foreground (user is on our site)

1. Firebase delivers message to the browser
2. `onMessage(messaging, handler)` fires the callback in `useFcmToken.js`
3. Handler checks `Notification.permission === "granted"`
4. Creates a **native notification** via `new Notification(title, { body, data: { url } })`
5. Also updates `latestNotification` state → triggers **in-app banner** (auto-dismiss 5s)
6. Click on either the native notification or the in-app banner → `navigate(link)` with React Router

```js
// useFcmToken.js — foreground handler
onMessage(m, (payload) => {
  const link = payload?.fcmOptions?.link || payload?.data?.link || HOME;
  const notification = new Notification(title, { body, data: { url: link } });
  setLatestNotification({ title, body, link });
  notification.onclick = () => { window.focus(); navigate(link); };
});
```

### Background (user is on another tab or site)

1. Firebase delivers message to the **service worker**
2. `onBackgroundMessage(payload)` fires
3. SW calls `self.registration.showNotification(title, options)`
4. User clicks the notification → `notificationclick` event fires
5. SW finds an existing window with matching URL, or opens a new one

```js
// firebase-messaging-sw.js — background handler
self.addEventListener("notificationclick", (event) => {
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    clients.matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const client of list) {
          if (client.url === url && "focus" in client)
            return client.focus();
        }
        if (clients.openWindow) return clients.openWindow(url);
      })
  );
});
```

---

## Data Flow Walkthrough

### Signup Flow (with device token)

```
User fills form → handleSubmit()
                       │
                       ▼
              useFcm().token  ← may be null if async fetch hasn't resolved
                       │
                       ▼
         payload = { ..., deviceToken: token || "" }
                       │
                       ▼
              POST /signup → Backend stores deviceToken
                       │
                       ▼
              login(responseUser, accessToken, refreshToken)
                       │
                       ▼
              Redirect to /user/dashboard
```

### Login Flow (missing device token — gap)

```
User enters email/password → LoginHandle()
                                  │
                                  ▼
                         POST /login
                                  │
                                  ▼
                         setAuthLogin()  ← no deviceToken sent
```

---

## Known Issues & Gaps

| # | Issue | Impact |
|---|---|---|
| 1 | **Token may be null on fast signup submit** — `useFcm()` token is fetched async; if user fills and submits quickly, `token` is still `null` and `token \|\| ""` becomes `""` | Backend receives empty deviceToken |
| 2 | **Login never sends deviceToken** — `Login.jsx` doesn't use `useFcm()` | New login sessions don't register the device for push |
| 3 | **Background notification `showNotification` missing `data`** — SW calls `showNotification(title, { body, icon })` without `data: { url: ... }` | Clicking a background notification always navigates to `/` regardless of the message link |
| 4 | **Dead `useFcmToken()` call in App.js** — App.js calls `useFcmToken()` and destructures `{deviceToken}` (undefined, hook returns `token`) | Useless re-render, no effect |
| 5 | **FcmProvider destructure mismatch** — `useFcmToken()` returns `{ token, permissionStatus, latestNotification }` but provider destructures `{ token, notificationPermissionStatus }` | `notificationPermissionStatus` is always `undefined` |
| 6 | **No token refresh logic** — Firebase may rotate tokens; the app never re-fetches | Token could become stale over time |
| 7 | **No token removal on logout** — `AuthProvider.logout()` doesn't call `POST /remove-device-token` | Backend accumulates stale device tokens |
| 8 | **Hardcoded Firebase config in SW** — `firebase-messaging-sw.js` has API keys inlined | Must be manually kept in sync with `.env` |

---

## Interview Prep

### Q: How do push notifications work in this app?

Push notifications use Firebase Cloud Messaging. When a user visits the site, the app requests notification permission and gets a unique FCM token tied to that browser. This token is sent to the backend on signup so the server can target the user later. When the server sends a push, FCM delivers it to the browser. If the app is in the foreground, an `onMessage` handler in React shows a native notification and an in-app banner. If the app is in the background, the service worker receives the event and shows a native notification. Clicking it navigates to the relevant page.

### Q: Where is the FCM token stored?

In React state (via `useFcmToken` hook) and exposed through React context (`FcmProvider` + `useFcm()` hook). It is also sent to the backend during signup as `deviceToken`.

### Q: What's the difference between foreground and background handling?

| State | Handler | Notification Type |
|---|---|---|
| Foreground | `onMessage()` in `useFcmToken.js` | Native `new Notification()` + in-app React banner |
| Background | `onBackgroundMessage()` in `firebase-messaging-sw.js` | Native `showNotification()` from service worker |

### Q: How would you fix the login not sending a device token?

Wrap the login callback with `useFcm()` to get the token, then after successful login, call `POST /update-device-token { deviceToken }` using the API service.

### Q: Why is a service worker needed?

The service worker is the JavaScript environment that runs even when the page is not active. Without it, the browser would have no way to receive and process push notifications when the tab is closed or the user is on another site.

### Q: What is the VAPID key?

VAPID (Voluntary Application Server Identification) is a protocol that allows the push service (FCM) to verify who sends the notification. The public VAPID key is provided to `getToken()` so FCM can associate the subscription with the app server.

### Q: How would you handle token refresh?

Use `onTokenRefresh()` (Firebase v8) or re-call `getToken()` periodically in v9+. On receiving a new token, send `POST /update-device-token { deviceToken }` to the backend so the old token is replaced.

---

## Appendix: Quick Debug Checklist

- [ ] Open DevTools → Application → Service Workers — is the SW registered?
- [ ] Open DevTools → Console — look for `[FCM]` logs
- [ ] Network tab — check that `deviceToken` is present in signup payload
- [ ] Application → Storage → Local Storage — check `fcmToken` (if saved manually)
- [ ] Send a test push from Firebase Console → see if notification arrives
- [ ] Check background: close the tab, send push via FCM Console, verify notification appears
