import { prisma } from "../config/prisma.js";

// Common project response fields
const projectInclude = {
  owner: {
    select: {
      id: true,
      name: true,
      email: true,
    },
  },
  _count: {
    select: {
      tasks: true,
      members: true,
      sprints: true,
    },
  },
};

// Create custom error
function projectNotFound() {
  const error = new Error("Project not found");
  error.status = 404;
  error.statusCode = 404;
  return error;
}

// 1. Create Project
export async function createProject(userId, data) {
  return prisma.project.create({
    data: {
      name: data.name,
      description: data.description,
      status: data.status || "PLANNED",
      priority: data.priority || "MEDIUM",
      ownerId: userId,

      members: {
        create: {
          userId: userId,
          role: "OWNER",
        },
      },
    },
    include: projectInclude,
  });
}

// 2. Get All User Projects
export async function getProjects(userId) {
  return prisma.project.findMany({
    where: {
      ownerId: userId,
    },
    include: projectInclude,
    orderBy: {
      createdAt: "desc",
    },
  });
}

// 3. Get Single Project
export async function getProjectById(userId, projectId) {
  const project = await prisma.project.findFirst({
    where: {
      id: projectId,
      ownerId: userId,
    },
    include: projectInclude,
  });

  if (!project) {
    throw projectNotFound();
  }

  return project;
}

// 4. Update Project
export async function updateProject(userId, projectId, data) {
  try {
    return await prisma.project.update({
      where: {
        id: projectId,
        ownerId: userId,
      },
      data: {
        name: data.name,
        description: data.description,
        status: data.status,
        priority: data.priority,
      },
      include: projectInclude,
    });
  } catch (error) {
    if (error.code === "P2025") {
      throw projectNotFound();
    }

    throw error;
  }
}

// 5. Delete Project
export async function deleteProject(userId, projectId) {
  try {
    await prisma.project.delete({
      where: {
        id: projectId,
        ownerId: userId,
      },
    });

    return {
      message: "Project deleted successfully",
    };
  } catch (error) {
    if (error.code === "P2025") {
      throw projectNotFound();
    }

    throw error;
  }
}