import app from "./app.js";
import { env } from "./config/env.js";
import { initDb } from "./db/db.js";

const main = async () => {
  await initDb();
  app.listen(env.port, () => {
    console.log(`The Express server is running on port ${env.port}`);
  });
};

main();