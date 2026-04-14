import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import mysql from "mysql2/promise";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("No DATABASE_URL available");
  process.exit(1);
}

const connection = await mysql.createConnection(url);
const db = drizzle(connection);
try {
  await migrate(db, { migrationsFolder: "./drizzle" });
  console.log("✓ Migration complete");
} catch (e: any) {
  console.error("Migration error:", e.message);
} finally {
  await connection.end();
}
