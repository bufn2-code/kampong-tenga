import { useEffect, useState } from "react";
import { onAuthStateChanged, type User } from "firebase/auth";

import { auth, db } from "../../lib/firebase";

import {
  signInWithGoogle,
  signOutUser,
  getAdminAccess,
  type AdminRole,
  type AdminPermission,
} from "@kampong-tenga/firebase";

export function useAdminAuth() {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [adminChecking, setAdminChecking] = useState(false);
  const [adminAllowed, setAdminAllowed] = useState(false);
  const [adminRole, setAdminRole] = useState<AdminRole | null>(null);
  const [adminPermissions, setAdminPermissions] = useState<
    AdminPermission[]
  >([]);
  const [authError, setAuthError] = useState("");

  useEffect(() => {
    let active = true;
    let requestId = 0;

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      const currentRequest = ++requestId;

      if (!active) return;

      setCurrentUser(user);
      setAdminAllowed(false);
      setAdminRole(null);
      setAdminPermissions([]);
      setAuthError("");
      setAuthLoading(false);

      if (!user) {
        setAdminChecking(false);
        return;
      }

      setAdminChecking(true);

      try {
        const access = await getAdminAccess(user, db);

        if (!active || currentRequest !== requestId) return;

        if (access?.isActive) {
          setAdminAllowed(true);
          setAdminRole(access.role);
          setAdminPermissions(access.permissions);
        } else {
          setAdminAllowed(false);
          setAdminRole(null);
          setAdminPermissions([]);
          setAuthError(
            "Akun ini belum memiliki undangan atau hak akses administrator yang aktif.",
          );
        }
      } catch (error) {
        console.error("Admin verification error:", error);

        if (!active || currentRequest !== requestId) return;

        setAdminAllowed(false);
        setAdminRole(null);
        setAdminPermissions([]);
        setAuthError(
          "Gagal memeriksa akses administrator. Periksa koneksi dan Firestore Rules.",
        );
      } finally {
        if (active && currentRequest === requestId) {
          setAdminChecking(false);
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function login() {
    try {
      setAuthError("");
      await signInWithGoogle(auth);
    } catch (error) {
      console.error("Google login error:", error);
      setAuthError("Login Google gagal. Silakan coba kembali.");
    }
  }

  async function logout() {
    try {
      setAuthError("");
      await signOutUser(auth);
    } catch (error) {
      console.error("Logout error:", error);
      setAuthError("Gagal keluar. Silakan coba kembali.");
    }
  }

  return {
    currentUser,
    authLoading,
    adminChecking,
    adminAllowed,
    adminRole,
    adminPermissions,
    authError,
    setAuthError,
    login,
    logout,
  };
}