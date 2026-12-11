import fs from "fs";
import os from "os";
import path from "path";
import { createSeedDatabaseState } from "./seed-data";
import type { DatabaseState } from "./types";

const PRIMARY_DATA_DIR = path.join(process.cwd(), "data");
const PRIMARY_DB_FILE = path.join(PRIMARY_DATA_DIR, "dawwar-db.json");
const FALLBACK_DB_FILE = path.join(os.tmpdir(), "dawwar-db.json");

let writeQueue = Promise.resolve();
let memoryFallbackDb: DatabaseState | null = null;

function resolveWritableDbFile(): string {
  try {
    if (!fs.existsSync(PRIMARY_DATA_DIR)) {
      fs.mkdirSync(PRIMARY_DATA_DIR, { recursive: true });
    }
    fs.accessSync(PRIMARY_DATA_DIR, fs.constants.W_OK);
    return PRIMARY_DB_FILE;
  } catch {
    return FALLBACK_DB_FILE;
  }
}

function ensureSeededFile(): { db: DatabaseState; filePath: string | null } {
  try {
    const targetFile = resolveWritableDbFile();
    if (!fs.existsSync(targetFile)) {
      const initial = createSeedDatabaseState();
      fs.writeFileSync(targetFile, JSON.stringify(initial, null, 2), "utf8");
      return { db: initial, filePath: targetFile };
    }
    const raw = fs.readFileSync(targetFile, "utf8");
    return { db: JSON.parse(raw) as DatabaseState, filePath: targetFile };
  } catch {
    if (!memoryFallbackDb) {
      memoryFallbackDb = createSeedDatabaseState();
    }
    return { db: memoryFallbackDb, filePath: null };
  }
}

export async function readLocalDb(): Promise<DatabaseState> {
  return ensureSeededFile().db;
}

export async function mutateLocalDb<T>(
  mutator: (db: DatabaseState) => T | Promise<T>
): Promise<T> {
  let result!: T;
  const run = async () => {
    const { db, filePath } = ensureSeededFile();
    result = await mutator(db);
    if (filePath) {
      fs.writeFileSync(filePath, JSON.stringify(db, null, 2), "utf8");
    } else {
      memoryFallbackDb = db;
    }
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

export async function resetLocalDb(): Promise<DatabaseState> {
  const initial = createSeedDatabaseState();
  try {
    const targetFile = resolveWritableDbFile();
    fs.writeFileSync(targetFile, JSON.stringify(initial, null, 2), "utf8");
  } catch {
    memoryFallbackDb = initial;
  }
  return initial;
}
