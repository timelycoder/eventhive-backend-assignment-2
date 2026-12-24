import app from "./app";
import config from "./config";
import { pool } from "./config/db";
import { initDatabase } from "./config/initDb";
// const port = 5000;

const startServer = async () => {
  const time = await pool.query("select NOW()");
  console.log("database connected successfully on :", time.rows[0].now);
  initDatabase();
  app.listen(config.port, () => {
    console.log(`Example app listening on port ${config.port}`);
  });
};
startServer();
