import { prisma } from "../config/prisma.js";

// Common task response fields
const taskInclude = {
  project: {
    select: {
      id: true,
      name: true,
    },
  },

  assignee: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },

  sprint: {
    select: {
      id: true,
      name: true,
    },
  },
};

// Custom error helper
function createError(message, statusCode = 404) {
  const error = new Error(message);

  error.status = statusCode;
  error.statusCode = statusCode;

  return error;
}

// Verify project ownership
async function verifyProject(userId, projectId, db = prisma) {
  const project = await db.project.findFirst({
    where: {
      id: projectId,
      ownerId: userId,
    },
    select: {
      id: true,
    },
  });

  if (!project) {
    throw createError("Project not found");
  }

  return project;
}

// Verify task ownership
async function verifyTask(userId, taskId, db = prisma) {
  const task = await db.task.findFirst({
    where: {
      id: taskId,
      project: {
        ownerId: userId,
      },
    },
  });

  if (!task) {
    throw createError("Task not found");
  }

  return task;
}

// 1. Create Task
export async function createTask(userId, data) {
  return prisma.$transaction(async (db) => {
    await verifyProject(userId, data.projectId, db);

    return db.task.create({
      data: {
        title: data.title,
        description: data.description,
        projectId: data.projectId,
        status: data.status ?? "TODO",
        priority: data.priority ?? "MEDIUM",

        dueDate: data.dueDate
          ? new Date(data.dueDate)
          : null,
      },

      include: taskInclude,
    });
  });
}

// 2. Get All Tasks
export async function getTasks(userId, projectId) {
  return prisma.task.findMany({
    where: {
      project: {
        ownerId: userId,
      },

      ...(projectId ? { projectId } : {}),
    },

    include: taskInclude,

    orderBy: {
      createdAt: "desc",
    },
  });
}

// 3. Get Single Task
export async function getTaskById(userId, taskId) {
  const task = await prisma.task.findFirst({
    where: {
      id: taskId,

      project: {
        ownerId: userId,
      },
    },

    include: taskInclude,
  });

  if (!task) {
    throw createError("Task not found");
  }

  return task;
}

// 4. Update Task
export async function updateTask(userId, taskId, data) {
  try {
    return await prisma.$transaction(async (db) => {
      const existingTask = await verifyTask(
        userId,
        taskId,
        db
      );

      const isProjectChanging =
        data.projectId !== undefined &&
        data.projectId !== existingTask.projectId;

      // Verify destination project
      if (isProjectChanging) {
        await verifyProject(userId, data.projectId, db);
      }

      return db.task.update({
        where: {
          id: taskId,

          project: {
            ownerId: userId,
          },
        },

        data: {
          title: data.title,
          description: data.description,
          projectId: data.projectId,
          status: data.status,
          priority: data.priority,

          ...(data.dueDate !== undefined
            ? {
                dueDate: data.dueDate
                  ? new Date(data.dueDate)
                  : null,
              }
            : {}),

          // Reset associations when moving projects
          ...(isProjectChanging
            ? {
                sprintId: null,
                assigneeId: null,
              }
            : {}),
        },

        include: taskInclude,
      });
    });
  } catch (error) {
    if (error.code === "P2025") {
      throw createError("Task not found");
    }

    throw error;
  }
}

// 5. Delete Task
export async function deleteTask(userId, taskId) {
  try {
    await prisma.task.delete({
      where: {
        id: taskId,

        project: {
          ownerId: userId,
        },
      },
    });

    return {
      message: "Task deleted successfully",
    };
  } catch (error) {
    if (error.code === "P2025") {
      throw createError("Task not found");
    }

    throw error;
  }
}