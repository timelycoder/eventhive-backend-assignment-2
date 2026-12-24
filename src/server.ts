import app from "./app";
import config from "./config";
import { pool } from "./config/db";
import { initDatabase } from "./config/initDb";

let dbInitPromise: Promise<void> | null = null;

const ensureDatabaseReady = async () => {
  if (!dbInitPromise) {
    dbInitPromise = (async () => {
      const time = await pool.query("select NOW()");
      console.log("database connected successfully on :", time.rows[0].now);
      await initDatabase();
    })().catch((error) => {
      dbInitPromise = null;
      throw error;
    });
  }
  return dbInitPromise;
};

const startServer = async () => {
  try {
    await ensureDatabaseReady();
    if (!process.env.VERCEL) {
      const port = Number(config.port) || 3000;
      app.listen(port, () => {
        console.log(`Example app listening on port ${port}`);
      });
    }
  } catch (error) {
    console.error("Failed to start server:", error);
  }
};

void startServer();
export default app;
