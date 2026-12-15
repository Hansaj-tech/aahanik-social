// Points the Admin SDK at the local Firebase Emulator Suite instead of a real
// project. Run `firebase emulators:start` (or `--only firestore,auth`) first.
process.env.FIRESTORE_EMULATOR_HOST ??= '127.0.0.1:8080'
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= '127.0.0.1:9099'
process.env.GCLOUD_PROJECT ??= 'demo-aahanik-social'
