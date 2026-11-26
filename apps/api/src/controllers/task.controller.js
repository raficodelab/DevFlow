import { z } from "zod";

import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from "../services/task.service.js";

// Task validation schema
const taskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Task title must contain at least 3 characters")
    .max(120, "Task title is too long"),

  description: z
    .string()
    .trim()
    .max(1000, "Description is too long")
    .nullable()
    .optional(),

  projectId: z
    .string()
    .uuid("Invalid project ID"),

  status: z
    .enum(["TODO", "IN_PROGRESS", "DONE"])
    .optional(),

  priority: z
    .enum(["LOW", "MEDIUM", "HIGH"])
    .optional(),

  dueDate: z
    .string()
    .date("Invalid due date")
    .nullable()
    .optional(),
}).strict();

// Update validation schema
const updateTaskSchema = taskSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

// Task ID validation
const taskIdSchema = z.string().uuid("Invalid task ID");

// Query parameter validation
const taskQuerySchema = z.object({
  projectId: z.string().uuid().optional(),
});

// Validation error response
function validationError(res, error) {
  return res.status(400).json({
    success: false,
    message: error.issues[0].message,
    errors: error.issues,
  });
}

// 1. Create Task
export async function createTaskController(req, res, next) {
  try {
    const validation = taskSchema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const task = await createTask(
      req.userId,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: { task },
    });
  } catch (error) {
    next(error);
  }
}

// 2. Get All Tasks
export async function getTasksController(req, res, next) {
  try {
    const validation = taskQuerySchema.safeParse(req.query);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const tasks = await getTasks(
      req.userId,
      validation.data.projectId
    );

    return res.status(200).json({
      success: true,
      data: { tasks },
    });
  } catch (error) {
    next(error);
  }
}

// 3. Get Single Task
export async function getTaskByIdController(req, res, next) {
  try {
    const validation = taskIdSchema.safeParse(req.params.id);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const task = await getTaskById(
      req.userId,
      validation.data
    );

    return res.status(200).json({
      success: true,
      data: { task },
    });
  } catch (error) {
    next(error);
  }
}

// 4. Update Task
export async function updateTaskController(req, res, next) {
  try {
    const idValidation = taskIdSchema.safeParse(req.params.id);

    if (!idValidation.success) {
      return validationError(res, idValidation.error);
    }

    const validation = updateTaskSchema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const task = await updateTask(
      req.userId,
      idValidation.data,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: { task },
    });
  } catch (error) {
    next(error);
  }
}

// 5. Delete Task
export async function deleteTaskController(req, res, next) {
  try {
    const validation = taskIdSchema.safeParse(req.params.id);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    await deleteTask(
      req.userId,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}