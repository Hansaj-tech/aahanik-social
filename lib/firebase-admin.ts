import 'server-only'
import { initializeApp, getApps, cert, type App } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { getMessaging } from 'firebase-admin/messaging'
import { getAuth } from 'firebase-admin/auth'
import { getStorage } from 'firebase-admin/storage'

let adminApp: App | undefined

function getAdminApp(): App {
  if (!adminApp) {
    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET
    if (getApps().length === 0) {
      // Emulator Suite: no real credentials needed, just a project id — the
      // Admin SDK skips auth entirely once it sees *_EMULATOR_HOST set.
      if (process.env.FIRESTORE_EMULATOR_HOST) {
        adminApp = initializeApp({ projectId: process.env.GCLOUD_PROJECT ?? 'demo-aahanik-social', storageBucket })
      } else if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON) {
        const sa = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON)
        adminApp = initializeApp({ credential: cert(sa), storageBucket })
      } else {
        adminApp = initializeApp({
          credential: cert({
            projectId:   process.env.FIREBASE_ADMIN_PROJECT_ID!,
            clientEmail: process.env.FIREBASE_ADMIN_CLIENT_EMAIL!,
            privateKey:  process.env.FIREBASE_ADMIN_PRIVATE_KEY!.replace(/\\n/g, '\n'),
          }),
          storageBucket,
        })
      }
    } else {
      adminApp = getApps()[0]
    }
  }
  return adminApp
}

let db: ReturnType<typeof getFirestore> | undefined

export function adminDb() {
  if (!db) {
    db = getFirestore(getAdminApp())
    // gRPC (the default transport) has a much heavier cold-start cost than REST on
    // serverless — every cold invocation pays for a full HTTP/2 channel + handshake
    // before the first query can even start. REST trades a little per-call overhead
    // for a much faster cold start, which is the one that actually matters here.
    db.settings({ preferRest: true })
  }
  return db
}
export const adminAuth = () => getAuth(getAdminApp())
export const adminMessaging = () => getMessaging(getAdminApp())
export const adminStorage = () => getStorage(getAdminApp()).bucket()
