# Cadence

Cadence is a collaborative retrospective board. Run the interactive preview without a cloud account using Bun: run bun install --frozen-lockfile, then bun run dev.

## Cloud configuration

For shared boards and Google Sign-In, copy .env.example to .env.local or supply the same settings at build time. Use your Firebase project's public web config and set the correct Firestore database ID. The browser key is visible to frontend users: restrict it to the intended sites and necessary Firebase APIs in Google Cloud. Never add service-account credentials or server-side API keys to VITE_ variables.

Configure authorized domains and Google sign-in in Firebase, and deploy firestore.rules to the Firestore database you intend to use. Without Firebase settings Cadence runs in preview mode and doesn't connect to the cloud.
