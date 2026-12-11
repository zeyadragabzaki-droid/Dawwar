import fs from "node:fs";
import path from "node:path";
import { isFirebaseAdminConfigured } from "../src/lib/firebase/admin";
import { seedFirestoreDb } from "../src/lib/db/firestore-store";

function loadEnvFile(filePath: string) {
  if (!fs.existsSync(filePath)) return;
  const content = fs.readFileSync(filePath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    let val = line.slice(eqIndex + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main() {
  loadEnvFile(path.join(process.cwd(), ".env.local"));
  loadEnvFile(path.join(process.cwd(), ".env"));

  if (!isFirebaseAdminConfigured()) {
    console.error(
      "[Dawwar Firebase Seed] Missing FIREBASE_PROJECT_ID / FIREBASE_CLIENT_EMAIL / FIREBASE_PRIVATE_KEY in environment."
    );
    process.exit(1);
  }
  await seedFirestoreDb();
  console.log("[Dawwar Firebase Seed] Successfully seeded all Firestore collections.");
}

main().catch((err) => {
  console.error("[Dawwar Firebase Seed] Error:", err);
  process.exit(1);
});
