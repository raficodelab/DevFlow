import express from "express";

import {
  createProjectController,
  getProjectsController,
  getProjectByIdController,
  updateProjectController,
  deleteProjectController,
} from "../controllers/project.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

// Protect all project routes
router.use(requireAuth);

// Create project
router.post("/", createProjectController);

// Get all projects
router.get("/", getProjectsController);

// Get single project
router.get("/:id", getProjectByIdController);

// Update project
router.patch("/:id", updateProjectController);

// Delete project
router.delete("/:id", deleteProjectController);

export default router;