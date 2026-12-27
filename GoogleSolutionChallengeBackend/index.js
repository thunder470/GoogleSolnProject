require("dotenv").config();

if (!process.env.JWT_SECRET) {
  console.error("Missing JWT_SECRET in .env");
  process.exit(1);
}
if (!process.env.MONGODB_URI && !process.env.MONGO_URI) {
  console.error("Missing MONGODB_URI in .env");
  process.exit(1);
}
if (!process.env.SERP_API_KEY && !process.env.SERPAPI_KEY) {
  console.warn("Missing SERP_API_KEY in .env (web ingestion disabled until configured)");
}

const path = require("path");
const compression = require("compression");
const cors = require("cors");
const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const mongoose = require("mongoose");

const connectDB = require("./config/db");
const apiRoutes = require("./routes");
const { startIngestionCron } = require("./services/ingestionCron");
const { notFoundHandler, errorHandler } = require("./middleware/errorHandler");

const app = express();

const isProduction = process.env.NODE_ENV === "production";
const allowedOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(",").map((origin) => origin.trim()).filter(Boolean)
  : [];

app.set("trust proxy", 1);
app.use(helmet());
app.use(
  cors({
    origin: allowedOrigins.length > 0 ? allowedOrigins : true,
    credentials: true
  })
);
app.use(compression());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

if (!isProduction) {
  app.use(morgan("dev"));
  // Expose only the developer API sandbox in non-production environments (never __dirname).
  app.get("/test.html", (req, res) => {
    res.sendFile(path.join(__dirname, "test.html"));
  });
}

app.use("/api", apiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

const PORT = Number(process.env.PORT) || 3000;

async function start() {
  try {
    await connectDB();
    if (process.env.INGESTION_CRON_ENABLED !== "false") {
      startIngestionCron();
    }
    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n${signal} received. Closing server gracefully...`);
      server.close(async () => {
        await mongoose.connection.close(false);
        process.exit(0);
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

module.exports = app;
