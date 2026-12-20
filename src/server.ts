import app from "./app.js";
import { initDb } from "./db/db.js";

const port = Number(process.env.PORT) || 5000;

const main = async () => {
  await initDb();
  app.listen(port, () => {
    console.log(`The Express server is running on port ${port}`);
  });
};

if (!process.env.VERCEL) {
  main();
}