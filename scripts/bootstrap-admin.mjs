import { Pool } from "pg";

const email = process.argv[2]?.trim().toLowerCase();
if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || !process.env.DATABASE_URL) {
  console.error("Set DATABASE_URL and run npm run admin:bootstrap -- owner@example.com");
  process.exit(1);
}
const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const client = await pool.connect();
try {
  await client.query("begin");
  await client.query("select pg_advisory_xact_lock(hashtextextended('tidy-bootstrap', 0))");
  const { rowCount } = await client.query("select id from users where role = 'admin' limit 1");
  if (rowCount) throw new Error("An admin account already exists.");
  const result = await client.query(
    "insert into users (email, role) values ($1, 'admin') on conflict (email) do nothing returning id", [email],
  );
  if (!result.rowCount) throw new Error("That email already belongs to an account.");
  await client.query("commit");
  console.log("Admin provisioned. Verify access by signing in through the email link.");
} catch (error) {
  await client.query("rollback");
  console.error("Admin was not provisioned:", error.message);
  process.exitCode = 1;
} finally {
  client.release();
  await pool.end();
}
