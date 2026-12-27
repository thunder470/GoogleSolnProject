const express = require("express");
const ingestionController = require("../controllers/ingestion.controller");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/ingest", authMiddleware.verifyToken, ingestionController.runIngestion);
router.get("/submissions", authMiddleware.verifyToken, ingestionController.getSubmissions);

module.exports = router;
