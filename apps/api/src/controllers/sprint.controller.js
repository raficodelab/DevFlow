import { z } from "zod";

import {
  createSprint,
  getSprints,
  getSprintById,
  updateSprint,
  deleteSprint,
} from "../services/sprint.service.js";

// Base sprint validation schema
const sprintSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Sprint name must contain at least 3 characters")
    .max(100, "Sprint name is too long"),

  goal: z
    .string()
    .trim()
    .max(1000, "Sprint goal is too long")
    .nullable()
    .optional(),

  projectId: z
    .string()
    .uuid("Invalid project ID"),

  startDate: z
    .string()
    .date("Invalid start date"),

  endDate: z
    .string()
    .date("Invalid end date"),

  taskIds: z
    .array(z.string().uuid("Invalid task ID"))
    .optional(),
}).strict();

// Validate sprint creation
const createSprintSchema = sprintSchema.refine(
  (data) => data.endDate >= data.startDate,
  {
    message: "End date cannot be before start date",
    path: ["endDate"],
  }
);

// Validate sprint updates
const updateSprintSchema = sprintSchema
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required",
    }
  )
  .refine(
    (data) =>
      !data.startDate ||
      !data.endDate ||
      data.endDate >= data.startDate,
    {
      message: "End date cannot be before start date",
      path: ["endDate"],
    }
  );

// Sprint ID validation
const sprintIdSchema = z
  .string()
  .uuid("Invalid sprint ID");

// Query parameter validation
const sprintQuerySchema = z.object({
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

// 1. Create Sprint
export async function createSprintController(
  req,
  res,
  next
) {
  try {
    const validation = createSprintSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const sprint = await createSprint(
      req.userId,
      validation.data
    );

    return res.status(201).json({
      success: true,
      message: "Sprint created successfully",
      data: { sprint },
    });
  } catch (error) {
    next(error);
  }
}

// 2. Get All Sprints
export async function getSprintsController(
  req,
  res,
  next
) {
  try {
    const validation = sprintQuerySchema.safeParse(
      req.query
    );

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const sprints = await getSprints(
      req.userId,
      validation.data.projectId
    );

    return res.status(200).json({
      success: true,
      data: { sprints },
    });
  } catch (error) {
    next(error);
  }
}

// 3. Get Single Sprint
export async function getSprintByIdController(
  req,
  res,
  next
) {
  try {
    const validation = sprintIdSchema.safeParse(
      req.params.id
    );

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const sprint = await getSprintById(
      req.userId,
      validation.data
    );

    return res.status(200).json({
      success: true,
      data: { sprint },
    });
  } catch (error) {
    next(error);
  }
}

// 4. Update Sprint
export async function updateSprintController(
  req,
  res,
  next
) {
  try {
    const idValidation = sprintIdSchema.safeParse(
      req.params.id
    );

    if (!idValidation.success) {
      return validationError(res, idValidation.error);
    }

    const validation = updateSprintSchema.safeParse(
      req.body
    );

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    const sprint = await updateSprint(
      req.userId,
      idValidation.data,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Sprint updated successfully",
      data: { sprint },
    });
  } catch (error) {
    next(error);
  }
}

// 5. Delete Sprint
export async function deleteSprintController(
  req,
  res,
  next
) {
  try {
    const validation = sprintIdSchema.safeParse(
      req.params.id
    );

    if (!validation.success) {
      return validationError(res, validation.error);
    }

    await deleteSprint(
      req.userId,
      validation.data
    );

    return res.status(200).json({
      success: true,
      message: "Sprint deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}