import { app } from "./app.js";
import { config } from "./config.js";
import { pool } from "./db.js";
import { seedDemoUsers } from "./seed.js";

try {
  await seedDemoUsers();
  const server = app.listen(config.port, () => console.log(`Service desk API listening on ${config.port}`));
  const shutdown = () => server.close(async () => {
    await pool.end();
    process.exit(0);
  });
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
} catch (error) {
  console.error("API startup failed", error);
  process.exitCode = 1;
  await pool.end();
}
