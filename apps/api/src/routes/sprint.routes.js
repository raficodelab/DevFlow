import express from "express";

import {
  createSprintController,
  getSprintsController,
  getSprintByIdController,
  updateSprintController,
  deleteSprintController,
} from "../controllers/sprint.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

// Protect all sprint routes
router.use(requireAuth);

// Create sprint
router.post("/", createSprintController);

// Get all sprints
router.get("/", getSprintsController);

// Get single sprint
router.get("/:id", getSprintByIdController);

// Update sprint
router.patch("/:id", updateSprintController);

// Delete sprint
router.delete("/:id", deleteSprintController);

export default router;