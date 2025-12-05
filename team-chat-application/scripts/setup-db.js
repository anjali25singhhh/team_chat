import dotenv from "dotenv";
import mysql from "mysql2/promise";
import fs from "fs";
import path from "path";

// Load .env.local
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, "..", ".env.local") });

async function setupDatabase() {
  console.log("\n=== Team Chat Application - Database Setup ===\n");

  const host = process.env.DATABASE_HOST || "localhost";
  const user = process.env.DATABASE_USER || "root";
  const password = process.env.DATABASE_PASSWORD || "";
  const port = Number.parseInt(process.env.DATABASE_PORT || "3306");

  console.log("Loaded configuration:");
  console.log("  Host:", host);
  console.log("  User:", user);
  console.log("  Port:", port);
  console.log("  Password:", password ? "***" + password.slice(-3) : "(empty)");
  console.log("");

  try {
    console.log(`Connecting to MySQL at ${host}:${port} as user '${user}'...`);

    const connection = await mysql.createConnection({
      host,
      user,
      password: password || undefined,
      port,
      multipleStatements: true,
    });

    console.log("✓ Connected to MySQL Server\n");

    const sqlFile = path.join(__dirname, "01_init_database.sql");
    const sql = fs.readFileSync(sqlFile, "utf8");

    console.log("Executing SQL migration...\n");

    await connection.query(sql);

    console.log("✓ Database tables created successfully");
    console.log("✓ Sample data inserted\n");

    await connection.end();

    console.log("=== Setup Complete ===\n");
    console.log("Next steps:");
    console.log("1. Run: npm run dev\n");
  } catch (error) {
    console.error("\n✗ Error during database setup:");
    console.error(error.message);

    if (error.code === "PROTOCOL_CONNECTION_LOST") {
      console.error("\nHint: Make sure MySQL Server is running");
    } else if (error.code === "ER_ACCESS_DENIED_ERROR") {
      console.error("\nHint: Check your MySQL password in .env.local");
      console.error("Current password value:", process.env.DATABASE_PASSWORD ? "***set***" : "***EMPTY***");
    } else if (error.code === "ER_BAD_DB_ERROR") {
      console.error("\nHint: Database does not exist, check MySQL connection");
    }

    process.exit(1);
  }
}

setupDatabase();
