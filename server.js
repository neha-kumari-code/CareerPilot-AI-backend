import "dotenv/config";
import app from "./src/app.js";
import connectToDB from "./src/config/database.js";

import {
  resume,
  jobDescription,
  selfDescription,
} from "./src/services/temp.js";

import generateInterviewReport from "./src/services/ai.service.js";

const PORT = 3000;

const startServer = async () => {
  try {
    await connectToDB();

    app.listen(PORT, () => {
      console.log(`App is running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
