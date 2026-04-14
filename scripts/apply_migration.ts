import mysql from "mysql2/promise";
import fs from "fs";

async function run() {
  const url = process.env.DATABASE_URL;
  if (!url) { console.error("No DATABASE_URL"); process.exit(1); }

  const connection = await mysql.createConnection(url);
  const sql = fs.readFileSync("./drizzle/0002_fair_randall_flagg.sql", "utf8");
  const statements = sql.split("--> statement-breakpoint").map(s => s.trim()).filter(Boolean);

  for (const stmt of statements) {
    try {
      await connection.execute(stmt);
      console.log("✓", stmt.slice(0, 70).replace(/\n/g, " "));
    } catch (e: any) {
      if (e.code === "ER_TABLE_EXISTS_ERROR" || e.code === "ER_DUP_KEYNAME") {
        console.log("⚠ Already exists, skipping:", stmt.slice(0, 60).replace(/\n/g, " "));
      } else {
        console.error("✗ Error:", e.message);
      }
    }
  }

  // Mark migration as applied in drizzle journal table if it exists
  try {
    await connection.execute(
      "INSERT IGNORE INTO `__drizzle_migrations` (hash, created_at) VALUES (?, ?)",
      ["0002_fair_randall_flagg", Date.now()]
    );
  } catch (_) { /* table may not exist */ }

  await connection.end();
  console.log("Done.");
}

run();
