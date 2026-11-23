const config = require("./config/env");
const db = require("./config/database");
const app = require("./app");

// Connect to the database before accepting requests.
db.connect()
  .then(() => {
    app.listen(config.port, () => {
      console.log(`Server is running on port ${config.port}`);
    });
  })
  .catch((error) => {
    console.error("Could not connect to the database:", error.message);
    process.exit(1);
  });
