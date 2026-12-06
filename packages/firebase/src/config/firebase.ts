import {
  initializeApp,
  getApps,
  getApp,
  type FirebaseOptions,
} from "firebase/app";

import { Capacitor } from "@capacitor/core";
import {
  getAuth,
  initializeAuth,
  indexedDBLocalPersistence,
} from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

export function initializeFirebase(config: FirebaseOptions) {
  const app =
    getApps().length === 0
      ? initializeApp(config)
      : getApp();

  const auth = Capacitor.isNativePlatform()
    ? initializeAuth(app, {
        persistence: indexedDBLocalPersistence,
      })
    : getAuth(app);

  return {
    app,
    auth,
    db: getFirestore(app),
    storage: getStorage(app),
  };
}
