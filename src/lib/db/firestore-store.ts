import { getAdminDb } from "../firebase/admin";
import { createSeedDatabaseState } from "./seed-data";
import type { DatabaseState } from "./types";

const COLLECTION_NAMES: Array<keyof DatabaseState> = [
  "users",
  "items",
  "itemPhotos",
  "securityQuestions",
  "claims",
  "collectionPoints",
  "handovers",
  "notifications",
  "fraudReports",
  "partners",
  "messages",
];

async function fetchCollection<T extends { id: string }>(
  name: string
): Promise<T[]> {
  const db = getAdminDb();
  const snap = await db.collection(name).get();
  return snap.docs.map((doc) => ({ ...(doc.data() as T), id: doc.id }));
}

export async function readFirestoreDb(): Promise<DatabaseState> {
  const [
    users,
    items,
    itemPhotos,
    securityQuestions,
    claims,
    collectionPoints,
    handovers,
    notifications,
    fraudReports,
    partners,
    messages,
  ] = await Promise.all(
    COLLECTION_NAMES.map((col) => fetchCollection<any>(col))
  );

  return {
    users,
    items,
    itemPhotos,
    securityQuestions,
    claims,
    collectionPoints,
    handovers,
    notifications,
    fraudReports,
    partners,
    messages,
  };
}

export async function seedFirestoreDb(): Promise<void> {
  const adminDb = getAdminDb();
  const seed = createSeedDatabaseState();

  for (const col of COLLECTION_NAMES) {
    const docs = seed[col] as Array<{ id: string }>;
    const batch = adminDb.batch();
    for (const entry of docs) {
      const ref = adminDb.collection(col).doc(entry.id);
      batch.set(ref, entry, { merge: true });
    }
    await batch.commit();
  }
}

export async function upsertFirestoreDoc<T extends { id: string }>(
  collectionName: keyof DatabaseState,
  record: T
): Promise<void> {
  const adminDb = getAdminDb();
  await adminDb.collection(collectionName).doc(record.id).set(record, { merge: true });
}

export async function deleteFirestoreDoc(
  collectionName: keyof DatabaseState,
  id: string
): Promise<void> {
  const adminDb = getAdminDb();
  await adminDb.collection(collectionName).doc(id).delete();
}
