import {
  collection,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
  type Firestore,
  type Timestamp,
} from "firebase/firestore";

import type { User } from "firebase/auth";

export type AdminRole = "owner" | "admin";

export type AdminPermission =
  | "Dashboard"
  | "Pesanan"
  | "Menu"
  | "Kategori"
  | "Promosi"
  | "Pelanggan";

export const ALL_ADMIN_PERMISSIONS: AdminPermission[] = [
  "Dashboard",
  "Pesanan",
  "Menu",
  "Kategori",
  "Promosi",
  "Pelanggan",
];

export const DEFAULT_ADMIN_PERMISSIONS: AdminPermission[] = [
  "Dashboard",
  "Pesanan",
];

export type AdminAccess = {
  uid: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  permissions: AdminPermission[];
};

export type AdminUser = {
  uid: string;
  email: string;
  role: AdminRole;
  isActive: boolean;
  permissions: AdminPermission[];
  createdAt?: Timestamp | null;
};

export type AdminInvitation = {
  email: string;
  role: "admin";
  isActive: boolean;
  permissions: AdminPermission[];
  createdAt?: Timestamp | null;
  createdBy: string;
};

const ADMIN_USERS = "adminUsers";
const ADMIN_INVITATIONS = "adminInvitations";

function normalizePermissions(value: unknown): AdminPermission[] {
  if (!Array.isArray(value)) {
    return [...DEFAULT_ADMIN_PERMISSIONS];
  }

  return ALL_ADMIN_PERMISSIONS.filter((permission) =>
    value.includes(permission),
  );
}

export function normalizeAdminEmail(email: string): string {
  return email.trim().toLowerCase();
}

export async function getAdminAccess(
  user: User,
  db: Firestore,
): Promise<AdminAccess | null> {
  if (!user.email || !user.emailVerified) {
    return null;
  }

  const adminRef = doc(db, ADMIN_USERS, user.uid);
  const adminSnapshot = await getDoc(adminRef);

  if (adminSnapshot.exists()) {
    const data = adminSnapshot.data();

    if (
      (data.role !== "owner" && data.role !== "admin") ||
      data.isActive !== true
    ) {
      return null;
    }

    return {
      uid: user.uid,
      email: user.email,
      role: data.role,
      isActive: true,
      permissions:
        data.role === "owner"
          ? [...ALL_ADMIN_PERMISSIONS]
          : normalizePermissions(data.permissions),
    };
  }

  const email = normalizeAdminEmail(user.email);
  const invitationRef = doc(db, ADMIN_INVITATIONS, email);
  const invitationSnapshot = await getDoc(invitationRef);

  if (!invitationSnapshot.exists()) {
    return null;
  }

  const invitation = invitationSnapshot.data();

  if (
    normalizeAdminEmail(invitation.email ?? "") !== email ||
    invitation.role !== "admin" ||
    invitation.isActive !== true
  ) {
    return null;
  }

  const permissions = normalizePermissions(invitation.permissions);

  await setDoc(adminRef, {
    email,
    role: "admin",
    isActive: true,
    permissions,
    createdAt: serverTimestamp(),
    invitedAt: serverTimestamp(),
  });

  return {
    uid: user.uid,
    email,
    role: "admin",
    isActive: true,
    permissions,
  };
}

export async function getAdminUsers(
  db: Firestore,
): Promise<AdminUser[]> {
  const snapshot = await getDocs(collection(db, ADMIN_USERS));

  return snapshot.docs.map((item) => {
    const data = item.data();

    return {
      uid: item.id,
      email: data.email ?? "",
      role: data.role,
      isActive: data.isActive === true,
      permissions:
        data.role === "owner"
          ? [...ALL_ADMIN_PERMISSIONS]
          : normalizePermissions(data.permissions),
      createdAt: data.createdAt ?? null,
    } as AdminUser;
  });
}

export async function getAdminInvitations(
  db: Firestore,
): Promise<AdminInvitation[]> {
  const snapshot = await getDocs(
    collection(db, ADMIN_INVITATIONS),
  );

  return snapshot.docs.map((item) => ({
    email: item.id,
    role: "admin",
    isActive: item.data().isActive === true,
    permissions: normalizePermissions(item.data().permissions),
    createdAt: item.data().createdAt ?? null,
    createdBy: item.data().createdBy ?? "",
  }));
}

export async function createAdminInvitation(
  db: Firestore,
  emailInput: string,
  ownerUid: string,
  permissions: AdminPermission[] = DEFAULT_ADMIN_PERMISSIONS,
): Promise<void> {
  const email = normalizeAdminEmail(emailInput);

  if (
    !email ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    throw new Error("Format email tidak valid.");
  }

  const safePermissions = ALL_ADMIN_PERMISSIONS.filter((permission) =>
    permissions.includes(permission),
  );

  if (safePermissions.length === 0) {
    throw new Error("Pilih minimal satu hak akses untuk Admin.");
  }

  const invitationRef = doc(
    db,
    ADMIN_INVITATIONS,
    email,
  );

  const existingInvitation = await getDoc(invitationRef);

  const invitationData = {
    email,
    role: "admin" as const,
    isActive: true,
    permissions: safePermissions,
    createdBy: ownerUid,
    createdAt: serverTimestamp(),
  };

  if (existingInvitation.exists()) {
    const existing = existingInvitation.data();

    if (existing.isActive === true) {
      throw new Error(
        "Email tersebut sudah terdaftar sebagai undangan aktif.",
      );
    }

    await updateDoc(invitationRef, invitationData);
    return;
  }

  await setDoc(invitationRef, invitationData);
}

export async function setAdminActiveStatus(
  db: Firestore,
  uid: string,
  isActive: boolean,
): Promise<void> {
  await updateDoc(doc(db, ADMIN_USERS, uid), {
    isActive,
  });
}

export async function setAdminPermissions(
  db: Firestore,
  uid: string,
  permissions: AdminPermission[],
): Promise<void> {
  const safePermissions = ALL_ADMIN_PERMISSIONS.filter((permission) =>
    permissions.includes(permission),
  );

  if (safePermissions.length === 0) {
    throw new Error("Pilih minimal satu hak akses untuk Admin.");
  }

  await updateDoc(doc(db, ADMIN_USERS, uid), {
    permissions: safePermissions,
  });
}

export async function revokeAdminAccess(
  db: Firestore,
  emailInput: string,
  uid?: string,
): Promise<void> {
  const email = normalizeAdminEmail(emailInput);
  const batch = writeBatch(db);

  batch.update(
    doc(db, ADMIN_INVITATIONS, email),
    { isActive: false },
  );

  if (uid) {
    batch.update(
      doc(db, ADMIN_USERS, uid),
      { isActive: false },
    );
  }

  await batch.commit();
}