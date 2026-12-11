import fs from "fs";
import path from "path";
import { createSeedDatabaseState } from "./seed-data";
import type { DatabaseState } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "dawwar-db.json");

let writeQueue = Promise.resolve();

function ensureSeededFile(): DatabaseState {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createSeedDatabaseState();
    fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  const raw = fs.readFileSync(DB_FILE, "utf8");
  return JSON.parse(raw) as DatabaseState;
}

export async function readLocalDb(): Promise<DatabaseState> {
  return ensureSeededFile();
}

export async function mutateLocalDb<T>(
  mutator: (db: DatabaseState) => T | Promise<T>
): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = ensureSeededFile();
    result = await mutator(db);
    fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf8");
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

export async function resetLocalDb(): Promise<DatabaseState> {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const initial = createSeedDatabaseState();
  fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2), "utf8");
  return initial;
}
