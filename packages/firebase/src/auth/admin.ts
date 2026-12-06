import type { User } from "firebase/auth";
import type { Firestore } from "firebase/firestore";

import { getAdminAccess } from "../firestore/adminManagement";

export async function isAdmin(
  user: User,
  db: Firestore,
): Promise<boolean> {
  const access = await getAdminAccess(user, db);

  return access !== null && access.isActive;
}

export { getAdminAccess };