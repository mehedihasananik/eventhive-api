import { env } from "node:process";
import app from "./app.js";
import { initDb } from "./db/db.js";


const main = async () => {
  await initDb();
  app.listen(env.port, () => {
    console.log(`The Express server is running on port ${env.port}`);
  });
};

main();