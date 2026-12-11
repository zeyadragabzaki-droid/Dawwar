import { resetLocalDb } from "../src/lib/db/local-store";

async function main() {
  const db = await resetLocalDb();
  console.log(
    `[Dawwar Seed] Seeded local database with ${db.users.length} users, ${db.items.length} items, ${db.collectionPoints.length} collection points, and ${db.partners.length} partners.`
  );
}

main().catch((err) => {
  console.error("[Dawwar Seed] Error:", err);
  process.exit(1);
});
