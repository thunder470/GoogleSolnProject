const express = require("express");
const authMiddleware = require("../middleware/authMiddleware");
const opportunityController = require("../controllers/opportunity.controller");

const router = express.Router();

// Static routes MUST be registered before /:id
router.get("/", opportunityController.listOpportunities);
router.get("/nearby", opportunityController.getNearbyOpportunities);
router.get("/my-tasks", authMiddleware.verifyToken, opportunityController.getMyTasks);
router.get("/:id", opportunityController.getOpportunityById);

router.post("/:id/join", authMiddleware.verifyToken, opportunityController.joinOpportunity);
router.post("/:id/leave", authMiddleware.verifyToken, opportunityController.leaveOpportunity);
router.post("/:id/complete", authMiddleware.verifyToken, opportunityController.completeOpportunity);
router.post("/:id/save", authMiddleware.verifyToken, opportunityController.toggleSaveOpportunity);

module.exports = router;
