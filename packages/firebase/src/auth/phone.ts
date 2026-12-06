import {
  PhoneAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  type Auth,
  type ConfirmationResult,
} from "firebase/auth";

export function createPhoneVerifier(
  auth: Auth,
  container: HTMLElement,
): RecaptchaVerifier {
  return new RecaptchaVerifier(auth, container, {
    size: "invisible",
  });
}

export async function sendPhoneOtp(
  auth: Auth,
  phoneNumber: string,
  verifier: RecaptchaVerifier,
): Promise<ConfirmationResult> {
  return signInWithPhoneNumber(auth, phoneNumber, verifier);
}

export async function verifyPhoneOtp(
  confirmation: ConfirmationResult,
  code: string,
) {
  return confirmation.confirm(code);
}

export { PhoneAuthProvider };
