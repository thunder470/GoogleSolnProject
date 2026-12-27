const express = require("express");
const submissionController = require("../controllers/submission.controller");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.use(authMiddleware.verifyToken);

router.post("/", submissionController.submitRawData);
router.post("/:id/process", submissionController.processSubmission);

module.exports = router;
