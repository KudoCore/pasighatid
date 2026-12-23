import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import { randomBytes } from "node:crypto";
const random = () => randomBytes(24).toString("hex");
if (!fs.existsSync(".env.local"))
  fs.writeFileSync(
    ".env.local",
    fs
      .readFileSync(".env.example", "utf8")
      .replace("replace", random())
      .replace("replace", random())
      .replace("replace", random().slice(0, 12)),
    { mode: 0o600 },
  );
process.loadEnvFile(".env.local");
const url = new URL(process.env.DATABASE_URL);
if (url.hostname !== "127.0.0.1" || url.port !== "55432")
  throw Error("Only for the sandbox cluster");
const db = new EmbeddedPostgres({
  databaseDir: process.cwd() + "/.data",
  user: "postgres",
  password: url.password,
  port: 55432,
  persistent: true,
  postgresFlags: ["-k", process.cwd() + "/.data", "-h", "127.0.0.1"],
});
if (!fs.existsSync(".data/PG_VERSION")) await db.initialise();
await db.start();
console.log("HATID sandbox ready");
process.on("SIGINT", async () => {
  await db.stop();
  process.exit();
});
