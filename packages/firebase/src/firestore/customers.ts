import {
  collection,
  deleteField,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  type Firestore,
  type Timestamp,
} from "firebase/firestore";

export type Customer = {
  id: string;
  displayName: string;
  firstOrderAt?: Timestamp | null;
  createdAt?: Timestamp | null;
};

export type CustomerProfile = {
  uid: string;
  displayName: string;
  phoneNumber: string;
  address: string;
  addressLabel: string;

  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
};

export type SaveCustomerProfileInput = {
  displayName: string;
  phoneNumber: string;
  address: string;
  addressLabel: string;

};

const CUSTOMERS_COLLECTION = "customers";

function validateUid(uid: string): void {
  if (!uid || !uid.trim()) {
    throw new Error("UID pelanggan tidak valid.");
  }
}

export async function getCustomerProfile(
  db: Firestore,
  uid: string,
): Promise<CustomerProfile | null> {
  validateUid(uid);

  const profileRef = doc(db, CUSTOMERS_COLLECTION, uid);
  const snapshot = await getDoc(profileRef);

  if (!snapshot.exists()) {
    return null;
  }

  const data = snapshot.data();

  return {
    uid,
    displayName:
      typeof data.displayName === "string" ? data.displayName : "",
    phoneNumber:
      typeof data.phoneNumber === "string" ? data.phoneNumber : "",
    address: typeof data.address === "string" ? data.address : "",
    addressLabel:
      typeof data.addressLabel === "string" ? data.addressLabel : "Rumah",

    createdAt: data.createdAt ?? null,
    updatedAt: data.updatedAt ?? null,
  };
}

export async function saveCustomerProfile(
  db: Firestore,
  uid: string,
  input: SaveCustomerProfileInput,
): Promise<void> {
  validateUid(uid);

  const displayName = input.displayName.trim();
  const phoneNumber = input.phoneNumber.trim();
  const address = input.address.trim();
  const addressLabel = input.addressLabel.trim();

  if (!displayName) {
    throw new Error("Nama pelanggan wajib diisi.");
  }

  if (!phoneNumber) {
    throw new Error("Nomor telepon pelanggan tidak tersedia.");
  }

  if (!address) {
    throw new Error("Alamat pengantaran wajib diisi.");
  }

  if (!addressLabel) {
    throw new Error("Label alamat wajib diisi.");
  }


  const profileRef = doc(db, CUSTOMERS_COLLECTION, uid);
  const existing = await getDoc(profileRef);

  const payload: Record<string, unknown> = {
    displayName,
    phoneNumber,
    address,
    addressLabel,
    updatedAt: serverTimestamp(),
  };

  if (!existing.exists()) {
    payload.createdAt = serverTimestamp();
  }

  payload.latitude = deleteField();
  payload.longitude = deleteField();
  payload.locationSource = deleteField();
  payload.locationUpdatedAt = deleteField();

  await setDoc(profileRef, payload, { merge: true });
}

export async function getCustomers(db: Firestore): Promise<Customer[]> {
  const snapshot = await getDocs(collection(db, CUSTOMERS_COLLECTION));

  return snapshot.docs
    .map((document) => {
      const data = document.data();

      return {
        id: document.id,
        displayName:
          typeof data.displayName === "string"
            ? data.displayName
            : "Pelanggan tanpa nama",
        firstOrderAt: data.firstOrderAt ?? null,
        createdAt: data.createdAt ?? null,
      };
    })
    .sort((a, b) => {
      const dateA =
        a.firstOrderAt?.toMillis() ?? a.createdAt?.toMillis() ?? 0;
      const dateB =
        b.firstOrderAt?.toMillis() ?? b.createdAt?.toMillis() ?? 0;

      return dateB - dateA;
    });
}
