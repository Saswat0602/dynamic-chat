# Giggle Web (Next.js)

## Overview
Giggle Web is the web client for the Giggle chat platform, built with Next.js and React. This README provides setup instructions, integration guides, and important commands for development, build, and deployment processes.

---

## Table of Contents
- [Prerequisites](#prerequisites)
- [Project Setup](#project-setup)
- [Development](#development)
- [Firebase Messaging / Web Push Integration](#firebase-messaging--web-push-integration)
- [Build & Deployment](#build--deployment)
- [Other Useful Commands](#other-useful-commands)
- [Troubleshooting](#troubleshooting)
- [Notes](#notes)

---

## Prerequisites
- Node.js >= 16.x
- npm >= 7.x or yarn
- (Optional) Firebase project for web push notifications

---

## Project Setup
1. **Clone the repository:**
   ```sh
   git clone <repo-url>
   cd giggle-web
   ```
2. **Install dependencies:**
   ```sh
   npm install
   # or
   yarn install
   ```

---

## Development
1. **Start the development server:**
   ```sh
   npm run dev
   # or
   yarn dev
   ```
2. **Open your browser:**
   Visit [http://localhost:3000](http://localhost:3000)

---

## Firebase Messaging / Web Push Integration
- If you want to enable push notifications on the web, you need to set up Firebase Cloud Messaging (FCM) for web.
- **Install Firebase:**
  ```sh
  npm install firebase
  # or
  yarn add firebase
  ```
- **Configure FCM:**
  1. Create a Firebase project and register your web app.
  2. Add your Firebase config to your project (e.g., in `utils/auth.ts` or a new `firebase.ts`).
  3. Set up service worker for FCM (see Firebase docs for details).
- **Example Initialization:**
  ```js
  // utils/firebase.ts
  import { initializeApp } from 'firebase/app';
  import { getMessaging } from 'firebase/messaging';
  
  const firebaseConfig = { /* your config */ };
  const app = initializeApp(firebaseConfig);
  export const messaging = getMessaging(app);
  ```
- **Note:** Web push requires HTTPS and a deployed service worker.

---

## Build & Deployment
- **Build for production:**
  ```sh
  npm run build
  # or
  yarn build
  ```
- **Start production server:**
  ```sh
  npm start
  # or
  yarn start
  ```
- **Deploy:**
  - You can deploy to Vercel, Netlify, or any Node.js hosting provider.
  - For static export (if supported):
    ```sh
    npm run export
    # or
    yarn export
    ```

---

## Other Useful Commands
- **Lint:**
  ```sh
  npm run lint
  # or
  yarn lint
  ```
- **Format:**
  ```sh
  npm run format
  # or
  yarn format
  ```
- **Test:**
  ```sh
  npm test
  # or
  yarn test
  ```

---

## Troubleshooting
- If you encounter issues, try deleting `node_modules` and reinstalling dependencies.
- Ensure your environment variables (e.g., for Firebase) are set correctly.
- For FCM, make sure your service worker is registered and your site is served over HTTPS.

---

## Notes
- Keep dependencies up to date.
- Always test production builds before deploying.
- For push notifications, follow Firebase and browser guidelines for permissions and service worker setup.
