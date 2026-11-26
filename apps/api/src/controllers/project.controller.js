import { z } from "zod";

import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
} from "../services/project.service.js";

// Project validation schema
const projectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Project name must contain at least 3 characters")
    .max(100, "Project name is too long"),

  description: z
    .string()
    .trim()
    .max(1000, "Description is too long")
    .nullable()
    .optional(),

  status: z
    .enum(["PLANNED", "IN_PROGRESS", "COMPLETED", "ON_HOLD"])
    .optional(),

  priority: z
    .enum(["LOW", "MEDIUM", "HIGH"])
    .optional(),
}).strict();

// Update validation schema
const updateProjectSchema = projectSchema
  .partial()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
  });

// Project ID validation
const projectIdSchema = z.string().uuid();

// Validation error response
function validationError(res, error) {
  return res.status(400).json({
    success: false,
    message: error.issues[0].message,
    errors: error.issues,
  });
}

// 1. Create Project
export async function createProjectController(req, res, next) {
  try {
    const validation = projectSchema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const project = await createProject(
      req.userId,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: { project },
    });
  } catch (error) {
    next(error);
  }
}

// 2. Get All Projects
export async function getProjectsController(req, res, next) {
  try {
    const projects = await getProjects(req.userId);

    return res.status(200).json({
      success: true,
      data: { projects },
    });
  } catch (error) {
    next(error);
  }
}

// 3. Get Single Project
export async function getProjectByIdController(req, res, next) {
  try {
    const validation = projectIdSchema.safeParse(req.params.id);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const project = await getProjectById(
      req.userId,
      validation.data
    );

    return res.status(200).json({
      success: true,
      data: { project },
    });
  } catch (error) {
    next(error);
  }
}

// 4. Update Project
export async function updateProjectController(req, res, next) {
  try {
    const idValidation = projectIdSchema.safeParse(req.params.id);

    if (!idValidation.success) {
      return validationError(res, idValidation.error);
    }

    const validation = updateProjectSchema.safeParse(req.body);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const project = await updateProject(
      req.userId,
      idValidation.data,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      data: { project },
    });
  } catch (error) {
    next(error);
  }
}

// 5. Delete Project
export async function deleteProjectController(req, res, next) {
  try {
    const validation = projectIdSchema.safeParse(req.params.id);

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    await deleteProject(req.userId, validation.data);

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}