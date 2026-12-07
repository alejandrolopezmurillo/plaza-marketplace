import { existsSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";

if (!existsSync(".env")) {
  writeFileSync(".env", `DATABASE_URL="file:./dev.db"\nAUTH_SECRET="${randomBytes(32).toString("base64")}"\nAUTH_TRUST_HOST=true\n`, { mode: 0o600 });
}
