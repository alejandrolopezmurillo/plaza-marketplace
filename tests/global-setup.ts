import { execSync } from "node:child_process";
import { rmSync } from "node:fs";

export default function setup() {
  rmSync("test.db", { force: true });
  execSync("npx prisma db push", { env: { ...process.env, DATABASE_URL: "file:./test.db" }, stdio: "pipe" });
}
