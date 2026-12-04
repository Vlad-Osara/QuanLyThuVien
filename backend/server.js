const app = require("./app");
const config = require("./app/config");
const MongoDB = require("./app/utils/mongodb.util");
const { ensureIndexes, seedInitialData } = require("./app/services/seed.service");
const { startScheduledJobs } = require("./app/services/cron.service");

async function startServer() {
  try {
    const client = await MongoDB.connect(config.db.uri);
    console.log("Connected to MongoDB database!");

    const db = client.db();
    await ensureIndexes(db);
    await seedInitialData(db);
    startScheduledJobs(client);

    const PORT = config.app.port;
    app.listen(PORT, () => {
      console.log(`Library Management Server is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Cannot start the server:", error);
    process.exit(1);
  }
}

startServer();
