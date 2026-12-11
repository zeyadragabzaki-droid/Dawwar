import { isFirebaseAdminConfigured } from "../firebase/admin";
import {
  deleteFirestoreDoc,
  readFirestoreDb,
  seedFirestoreDb,
  upsertFirestoreDoc,
} from "./firestore-store";
import { mutateLocalDb, readLocalDb } from "./local-store";
import type { DatabaseState } from "./types";

export function getActiveDataDriver(): "firebase" | "local" {
  const forced = process.env.DATA_DRIVER?.toLowerCase();
  if (forced === "local") return "local";
  if (forced === "firebase") return "firebase";
  return isFirebaseAdminConfigured() ? "firebase" : "local";
}

export async function readDb(): Promise<DatabaseState> {
  if (getActiveDataDriver() === "firebase") {
    return readFirestoreDb();
  }
  return readLocalDb();
}

/**
 * Runs a state mutation against either Firestore (persisting diffed docs)
 * or the local persistent JSON store.
 */
export async function mutateDb<T>(
  mutator: (db: DatabaseState) => T | Promise<T>
): Promise<T> {
  if (getActiveDataDriver() === "local") {
    return mutateLocalDb(mutator);
  }

  // Firebase Firestore mode: read current state, compute diff, persist changes
  const before = await readFirestoreDb();
  const working: DatabaseState = JSON.parse(JSON.stringify(before));
  const result = await mutator(working);

  const keys = Object.keys(working) as Array<keyof DatabaseState>;
  for (const col of keys) {
    const prevMap = new Map(
      (before[col] as Array<{ id: string }>).map((item) => [item.id, item])
    );
    const nextMap = new Map(
      (working[col] as Array<{ id: string }>).map((item) => [item.id, item])
    );

    for (const [id, nextDoc] of nextMap.entries()) {
      const prevDoc = prevMap.get(id);
      if (!prevDoc || JSON.stringify(prevDoc) !== JSON.stringify(nextDoc)) {
        await upsertFirestoreDoc(col, nextDoc);
      }
    }

    for (const id of prevMap.keys()) {
      if (!nextMap.has(id)) {
        await deleteFirestoreDoc(col, id);
      }
    }
  }

  return result;
}

export async function ensureSeeded(): Promise<void> {
  if (getActiveDataDriver() === "firebase") {
    const db = await readFirestoreDb();
    if (db.users.length === 0) {
      await seedFirestoreDb();
    }
    return;
  }
  await readLocalDb();
}
