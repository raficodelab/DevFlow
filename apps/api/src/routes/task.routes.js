import express from "express";

import {
  createTaskController,
  getTasksController,
  getTaskByIdController,
  updateTaskController,
  deleteTaskController,
} from "../controllers/task.controller.js";

import { requireAuth } from "../middleware/auth.middleware.js";

const router = express.Router();

// Protect all task routes
router.use(requireAuth);

// Create task
router.post("/", createTaskController);

// Get all tasks
router.get("/", getTasksController);

// Get single task
router.get("/:id", getTaskByIdController);

// Update task
router.patch("/:id", updateTaskController);

// Delete task
router.delete("/:id", deleteTaskController);

export default router;