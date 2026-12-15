// Same init as lib/firebase-admin.ts, duplicated here because that file
// imports 'server-only', which unconditionally throws outside Next's own
// bundler (Next swaps it for a no-op; plain tsx/node does not) — so CLI
// scripts can't import it directly.
import { initializeApp, getApps, cert, type App } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'

let adminApp: App | undefined

function getAdminApp(): App {
  if (!adminApp) {
    if (getApps().length === 0) {
      if (process.env.FIRESTORE_EMULATOR_HOST) {
        adminApp = initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'demo-aahanik-social' })
      } else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
        adminApp = initializeApp({ credential: cert(sa) })
      } else {
        adminApp = initializeApp({
          credential: cert({
            projectId: process.env.FIREBASE_ADMIN_PROJECT_ID!,
            clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL!,
            privateKey: process.env.FIREBASE_ADMIN_PRIVATE_KEY!.replace(/\\n/g, '\n'),
          }),
        })
      }
    } else {
      adminApp = getApps()[0]
    }
  }
  return adminApp
}

export const adminDb = () => getFirestore(getAdminApp())
