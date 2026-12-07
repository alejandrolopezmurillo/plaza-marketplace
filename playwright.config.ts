import { defineConfig } from "@playwright/test";

const env = { DATABASE_URL: "file:./e2e.db", UPLOAD_DIR: "uploads/e2e" };

// Usa el Chrome instalado y una base propia, que se recrea en cada ejecución.
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  use: { baseURL: "http://localhost:3100", channel: "chrome" },
  webServer: {
    command: "rm -f e2e.db && npx prisma db push && npx tsx prisma/seed.ts && npx next build && npx next start -p 3100",
    url: "http://localhost:3100",
    env,
    timeout: 240_000,
    reuseExistingServer: false,
  },
});
