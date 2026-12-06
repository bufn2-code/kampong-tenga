import { Capacitor } from "@capacitor/core";
import { FirebaseAuthentication } from "@capacitor-firebase/authentication";
import {
  GoogleAuthProvider,
  signInWithCredential,
  signInWithPopup,
  signOut,
  type Auth,
} from "firebase/auth";

export async function signInWithGoogle(auth: Auth) {
  if (Capacitor.isNativePlatform()) {
    const result = await FirebaseAuthentication.signInWithGoogle();

    const idToken = result.credential?.idToken;

    if (!idToken) {
      throw new Error(
        "Google Sign-In tidak menghasilkan ID token. Periksa konfigurasi Firebase Android dan SHA-1."
      );
    }

    const credential = GoogleAuthProvider.credential(idToken);

    return signInWithCredential(auth, credential);
  }

  const provider = new GoogleAuthProvider();

  provider.setCustomParameters({
    prompt: "select_account",
  });

  return signInWithPopup(auth, provider);
}

export async function signOutUser(auth: Auth) {
  if (Capacitor.isNativePlatform()) {
    await FirebaseAuthentication.signOut();
  }

  return signOut(auth);
}
