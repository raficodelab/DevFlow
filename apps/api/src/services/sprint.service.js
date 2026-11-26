import { prisma } from "../config/prisma.js";

// Common sprint response fields
const sprintInclude = {
  project: {
    select: {
      id: true,
      name: true,
    },
  },

  tasks: {
    select: {
      id: true,
      title: true,
      status: true,
      priority: true,
      projectId: true,
      sprintId: true,
      dueDate: true,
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
async function verifyProject(userId, projectId, db) {
  const project = await db.project.findFirst({
    where: {
      id: projectId,
      ownerId: userId,
    },
  });

  if (!project) {
    throw createError("Project not found");
  }

  return project;
}

// Verify sprint ownership
async function verifySprint(userId, sprintId, db) {
  const sprint = await db.sprint.findFirst({
    where: {
      id: sprintId,
      project: {
        ownerId: userId,
      },
    },

    include: sprintInclude,
  });

  if (!sprint) {
    throw createError("Sprint not found");
  }

  return sprint;
}

// Validate sprint dates
function validateDates(startDate, endDate) {
  if (
    Number.isNaN(startDate.getTime()) ||
    Number.isNaN(endDate.getTime())
  ) {
    throw createError("Invalid sprint dates", 400);
  }

  if (endDate < startDate) {
    throw createError(
      "End date cannot be before start date",
      400
    );
  }
}

// Validate selected tasks
async function verifyTasks(
  db,
  projectId,
  taskIds,
  sprintId = null
) {
  const uniqueIds = [...new Set(taskIds)];

  if (uniqueIds.length === 0) {
    return [];
  }

  const tasks = await db.task.findMany({
    where: {
      id: {
        in: uniqueIds,
      },

      projectId,
    },
  });

  if (tasks.length !== uniqueIds.length) {
    throw createError(
      "All selected tasks must belong to the sprint project",
      400
    );
  }

  const conflictingTask = tasks.find(
    (task) =>
      task.sprintId !== null &&
      task.sprintId !== sprintId
  );

  if (conflictingTask) {
    throw createError(
      `Task "${conflictingTask.title}" already belongs to another sprint`,
      409
    );
  }

  return uniqueIds;
}

// Assign tasks without stealing from another sprint
async function assignTasks(
  db,
  projectId,
  sprintId,
  taskIds
) {
  if (taskIds.length === 0) return;

  const result = await db.task.updateMany({
    where: {
      id: {
        in: taskIds,
      },

      projectId,

      OR: [
        { sprintId: null },
        { sprintId },
      ],
    },

    data: {
      sprintId,
    },
  });

  if (result.count !== taskIds.length) {
    throw createError(
      "Task assignments changed. Please refresh and try again.",
      409
    );
  }
}

// Format sprint response
function formatSprint(sprint) {
  const tasks = sprint.tasks ?? [];

  const completedTasks = tasks.filter(
    (task) => task.status === "DONE"
  ).length;

  const totalTasks = tasks.length;

  const progress = totalTasks
    ? Math.round(
        (completedTasks / totalTasks) * 100
      )
    : 0;

  return {
    ...sprint,

    taskIds: tasks.map((task) => task.id),

    totalTasks,

    completedTasks,

    progress,
  };
}

// 1. Create Sprint
export async function createSprint(userId, data) {
  return prisma.$transaction(async (db) => {
    await verifyProject(
      userId,
      data.projectId,
      db
    );

    const startDate = new Date(data.startDate);
    const endDate = new Date(data.endDate);

    validateDates(startDate, endDate);

    const taskIds = await verifyTasks(
      db,
      data.projectId,
      data.taskIds ?? []
    );

    const sprint = await db.sprint.create({
      data: {
        name: data.name,
        goal: data.goal,
        projectId: data.projectId,
        startDate,
        endDate,
      },
    });

    await assignTasks(
      db,
      data.projectId,
      sprint.id,
      taskIds
    );

    const createdSprint = await verifySprint(
      userId,
      sprint.id,
      db
    );

    return formatSprint(createdSprint);
  });
}

// 2. Get All Sprints
export async function getSprints(userId, projectId) {
  const sprints = await prisma.sprint.findMany({
    where: {
      project: {
        ownerId: userId,
      },

      ...(projectId ? { projectId } : {}),
    },

    include: sprintInclude,

    orderBy: {
      createdAt: "desc",
    },
  });

  return sprints.map(formatSprint);
}

// 3. Get Single Sprint
export async function getSprintById(
  userId,
  sprintId
) {
  const sprint = await verifySprint(
    userId,
    sprintId,
    prisma
  );

  return formatSprint(sprint);
}

// 4. Update Sprint
export async function updateSprint(
  userId,
  sprintId,
  data
) {
  return prisma.$transaction(async (db) => {
    const existingSprint = await verifySprint(
      userId,
      sprintId,
      db
    );

    const projectId =
      data.projectId ?? existingSprint.projectId;

    const isProjectChanging =
      projectId !== existingSprint.projectId;

    await verifyProject(userId, projectId, db);

    const startDate = data.startDate
      ? new Date(data.startDate)
      : existingSprint.startDate;

    const endDate = data.endDate
      ? new Date(data.endDate)
      : existingSprint.endDate;

    validateDates(startDate, endDate);

    const selectedTaskIds =
      data.taskIds ??
      (isProjectChanging
        ? []
        : existingSprint.tasks.map(
            (task) => task.id
          ));

    const taskIds = await verifyTasks(
      db,
      projectId,
      selectedTaskIds,
      sprintId
    );

    // Remove tasks no longer selected
    await db.task.updateMany({
      where: {
        sprintId,

        ...(taskIds.length > 0
          ? {
              id: {
                notIn: taskIds,
              },
            }
          : {}),
      },

      data: {
        sprintId: null,
      },
    });

    // Update sprint information
    await db.sprint.update({
      where: {
        id: sprintId,

        project: {
          ownerId: userId,
        },
      },

      data: {
        name: data.name,
        goal: data.goal,
        projectId,
        startDate,
        endDate,
      },
    });

    // Assign selected tasks
    await assignTasks(
      db,
      projectId,
      sprintId,
      taskIds
    );

    const updatedSprint = await verifySprint(
      userId,
      sprintId,
      db
    );

    return formatSprint(updatedSprint);
  });
}

// 5. Delete Sprint
export async function deleteSprint(
  userId,
  sprintId
) {
  return prisma.$transaction(async (db) => {
    await verifySprint(
      userId,
      sprintId,
      db
    );

    // Unassign tasks without deleting them
    await db.task.updateMany({
      where: {
        sprintId,
      },

      data: {
        sprintId: null,
      },
    });

    await db.sprint.delete({
      where: {
        id: sprintId,

        project: {
          ownerId: userId,
        },
      },
    });

    return {
      message: "Sprint deleted successfully",
    };
  });
}