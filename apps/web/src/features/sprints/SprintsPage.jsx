
import { useMemo, useState } from "react";

import {
  CalendarDays,
  Plus,
  Pencil,
  Trash2,
  X,
  LoaderCircle,
  AlertCircle,
} from "lucide-react";

import { useSprints } from "./useSprints";
import { useProjects } from "../projects/useProjects";
import { useTasks } from "../tasks/useTasks";

import "./SprintsPage.css";
import "../../pages/ProjectsPage.css";

const emptyForm = {
  name: "",
  goal: "",
  projectId: "",
  startDate: "",
  endDate: "",
  taskIds: [],
};

export default function SprintsPage() {
  const {
    sprints,
    loading,
    error,
    addSprint,
    updateSprint,
    deleteSprint,
    refreshSprints,
  } = useSprints();

  const {
    projects,
    loading: projectsLoading,
    error: projectsError,
    refreshProjects,
  } = useProjects();

  const {
    tasks,
    loading: tasksLoading,
    error: tasksError,
    refreshTasks,
  } = useTasks();

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [formError, setFormError] = useState("");
  const [actionError, setActionError] = useState("");

  const isLoading =
    loading || projectsLoading || tasksLoading;

  const isBusy =
    submitting || Boolean(deletingId);

  const hasError =
    error || projectsError || tasksError;

  // Get tasks belonging to selected project
  const availableTasks = useMemo(
    () =>
      tasks.filter(
        (task) => task.projectId === form.projectId
      ),
    [tasks, form.projectId]
  );

  // Refresh all related modules
  async function refreshRelatedData() {
    const results = await Promise.allSettled([
      refreshTasks(),
      refreshProjects(),
      refreshSprints(),
    ]);

    if (
      results.some(
        (result) => result.status === "rejected"
      )
    ) {
      setActionError(
        "Changes saved, but some data could not be refreshed. Please retry."
      );
    }
  }

  // Retry failed requests
  async function handleRetry() {
    setActionError("");

    await Promise.allSettled([
      refreshSprints(),
      refreshProjects(),
      refreshTasks(),
    ]);
  }

  // Open create sprint form
  function openCreate() {
    setEditingId(null);
    setFormError("");
    setActionError("");

    setForm({
      ...emptyForm,
      projectId: projects[0]?.id ?? "",
      taskIds: [],
    });

    setShowForm(true);
  }

  // Open edit sprint form
  function openEdit(sprint) {
    setEditingId(sprint.id);
    setFormError("");
    setActionError("");

    setForm({
      name: sprint.name,
      goal: sprint.goal ?? "",
      projectId: sprint.projectId,
      startDate: sprint.startDate ?? "",
      endDate: sprint.endDate ?? "",

      taskIds: tasks
        .filter(
          (task) => task.sprintId === sprint.id
        )
        .map((task) => task.id),
    });

    setShowForm(true);
  }

  // Close form safely
  function closeForm() {
    if (submitting) return;

    setShowForm(false);
    setEditingId(null);
    setFormError("");
    setForm(emptyForm);
  }

  // Create or update sprint
  async function handleSubmit(event) {
    event.preventDefault();

    if (submitting) return;

    setFormError("");
    setActionError("");

    const name = form.name.trim();
    const goal = form.goal.trim();

    if (name.length < 3) {
      setFormError(
        "Sprint name must contain at least 3 characters."
      );
      return;
    }

    if (!form.projectId) {
      setFormError("Please select a project.");
      return;
    }

    if (!form.startDate || !form.endDate) {
      setFormError(
        "Start date and end date are required."
      );
      return;
    }

    if (form.endDate < form.startDate) {
      setFormError(
        "End date cannot be before start date."
      );
      return;
    }

    const data = {
      ...form,
      name,
      goal,
    };

    setSubmitting(true);

    try {
      if (editingId) {
        await updateSprint(editingId, data);
      } else {
        await addSprint(data);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(emptyForm);

      await refreshRelatedData();
    } catch (error) {
      setFormError(
        error.message || "Failed to save sprint."
      );
    } finally {
      setSubmitting(false);
    }
  }

  // Select or remove task
  function toggleTask(taskId) {
    if (submitting) return;

    const task = tasks.find(
      (item) => item.id === taskId
    );

    if (!task) return;

    if (task.projectId !== form.projectId) {
      return;
    }

    if (
      task.sprintId &&
      task.sprintId !== editingId
    ) {
      return;
    }

    setForm((prev) => ({
      ...prev,

      taskIds: prev.taskIds.includes(taskId)
        ? prev.taskIds.filter(
            (id) => id !== taskId
          )
        : [...prev.taskIds, taskId],
    }));
  }

  // Delete sprint
  async function handleDelete(sprint) {
    if (isBusy) return;

    const confirmed = window.confirm(
      `Delete sprint "${sprint.name}"? Assigned tasks will not be deleted.`
    );

    if (!confirmed) return;

    setDeletingId(sprint.id);
    setActionError("");

    try {
      await deleteSprint(sprint.id);

      await refreshRelatedData();
    } catch (error) {
      setActionError(
        error.message || "Failed to delete sprint."
      );
    } finally {
      setDeletingId(null);
    }
  }

  // Calculate live progress from shared task data
  function getSprintStats(sprint) {
    const assignedTasks = tasks.filter(
      (task) =>
        task.projectId === sprint.projectId &&
        task.sprintId === sprint.id
    );

    const totalTasks = assignedTasks.length;

    const completedTasks = assignedTasks.filter(
      (task) => task.status === "Done"
    ).length;

    const progress = totalTasks
      ? Math.round(
          (completedTasks / totalTasks) * 100
        )
      : 0;

    return {
      totalTasks,
      completedTasks,
      progress,
    };
  }

  return (
    <div className="sprints-page">
      <div className="sprints-heading">
        <div>
          <h1>Sprint Planning</h1>

          <p>
            Plan iterations, assign tasks, and track
            progress.
          </p>
        </div>

        <button
          className="primary-btn"
          onClick={openCreate}
          disabled={
            projects.length === 0 ||
            isLoading ||
            isBusy ||
            Boolean(hasError)
          }
        >
          <Plus size={18} />
          New Sprint
        </button>
      </div>

      {/* API errors */}
      {hasError && (
        <div className="sprint-api-error">
          <AlertCircle size={19} />

          <span>{hasError}</span>

          <button
            type="button"
            onClick={handleRetry}
            disabled={isBusy || isLoading}
          >
            Retry
          </button>
        </div>
      )}

      {/* Action errors */}
      {actionError && (
        <div className="sprint-api-error">
          <AlertCircle size={19} />

          <span>{actionError}</span>

          <button
            type="button"
            onClick={handleRetry}
            disabled={isBusy || isLoading}
          >
            Retry
          </button>

          <button
            type="button"
            aria-label="Dismiss error"
            onClick={() => setActionError("")}
          >
            <X size={17} />
          </button>
        </div>
      )}

      {/* Loading state */}
      {isLoading && (
        <div className="sprints-loading">
          <LoaderCircle
            size={25}
            className="sprint-spinner"
          />

          <p>Loading sprints...</p>
        </div>
      )}

      {/* No project */}
      {!isLoading &&
        !hasError &&
        projects.length === 0 && (
          <p>
            Create a project first to start sprint
            planning.
          </p>
        )}

      {/* Sprint cards */}
      {!isLoading && !hasError && (
        <div className="sprints-grid">
          {sprints.map((sprint) => {
            const {
              progress,
              totalTasks,
              completedTasks,
            } = getSprintStats(sprint);

            const project = projects.find(
              (item) =>
                item.id === sprint.projectId
            );

            return (
              <article
                className="sprint-card"
                key={sprint.id}
              >
                <div className="sprint-card-top">
                  <span className="sprint-icon">
                    <CalendarDays size={21} />
                  </span>

                  <span className="sprint-project">
                    {project?.name ??
                      sprint.project?.name ??
                      "Deleted Project"}
                  </span>
                </div>

                <h2>{sprint.name}</h2>

                <p>
                  {sprint.goal ||
                    "No sprint goal provided."}
                </p>

                <div className="sprint-dates">
                  <span>
                    Start: {sprint.startDate}
                  </span>

                  <span>
                    End: {sprint.endDate}
                  </span>
                </div>

                <div className="sprint-progress-heading">
                  <strong>Progress</strong>
                  <span>{progress}%</span>
                </div>

                <div className="sprint-progress-track">
                  <div
                    className="sprint-progress-fill"
                    style={{
                      width: `${progress}%`,
                    }}
                  />
                </div>

                <small>
                  {completedTasks} of {totalTasks} tasks
                  completed
                </small>

                <div className="sprint-actions">
                  <button
                    onClick={() => openEdit(sprint)}
                    disabled={isBusy}
                  >
                    <Pencil size={15} />
                    Edit
                  </button>

                  <button
                    className="delete-btn"
                    onClick={() =>
                      handleDelete(sprint)
                    }
                    disabled={isBusy}
                  >
                    {deletingId === sprint.id ? (
                      <LoaderCircle
                        size={15}
                        className="sprint-spinner"
                      />
                    ) : (
                      <Trash2 size={15} />
                    )}

                    {deletingId === sprint.id
                      ? "Deleting..."
                      : "Delete"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Empty state */}
      {!isLoading &&
        !hasError &&
        sprints.length === 0 && (
          <div className="sprints-empty">
            <CalendarDays size={35} />

            <h2>No sprints yet</h2>

            <p>
              Create your first sprint to organize
              work.
            </p>
          </div>
        )}

      {/* Create / Edit modal */}
      {showForm && (
        <div className="project-modal-overlay">
          <div
            className="project-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="sprint-form-title"
          >
            <div className="project-modal-heading">
              <h2 id="sprint-form-title">
                {editingId
                  ? "Edit Sprint"
                  : "Create Sprint"}
              </h2>

              <button
                type="button"
                aria-label="Close form"
                onClick={closeForm}
                disabled={submitting}
              >
                <X size={20} />
              </button>
            </div>

            {formError && (
              <div
                className="sprint-api-error"
                role="alert"
              >
                <AlertCircle size={18} />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit}>
              <label htmlFor="sprint-name">
                Sprint Name
              </label>

              <input
                id="sprint-name"
                required
                minLength={3}
                maxLength={100}
                disabled={submitting}
                placeholder="Enter sprint name"
                value={form.name}
                onChange={(event) =>
                  setForm({
                    ...form,
                    name: event.target.value,
                  })
                }
              />

              <label htmlFor="sprint-goal">
                Sprint Goal
              </label>

              <textarea
                id="sprint-goal"
                rows={3}
                maxLength={1000}
                disabled={submitting}
                placeholder="What should this sprint achieve?"
                value={form.goal}
                onChange={(event) =>
                  setForm({
                    ...form,
                    goal: event.target.value,
                  })
                }
              />

              <label htmlFor="sprint-project">
                Project
              </label>

              <select
                id="sprint-project"
                required
                disabled={submitting}
                value={form.projectId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    projectId: event.target.value,
                    taskIds: [],
                  })
                }
              >
                {projects.map((project) => (
                  <option
                    key={project.id}
                    value={project.id}
                  >
                    {project.name}
                  </option>
                ))}
              </select>

              <label htmlFor="sprint-start">
                Start Date
              </label>

              <input
                id="sprint-start"
                type="date"
                required
                disabled={submitting}
                value={form.startDate}
                onChange={(event) =>
                  setForm({
                    ...form,
                    startDate: event.target.value,
                  })
                }
              />

              <label htmlFor="sprint-end">
                End Date
              </label>

              <input
                id="sprint-end"
                type="date"
                required
                disabled={submitting}
                min={form.startDate || undefined}
                value={form.endDate}
                onChange={(event) =>
                  setForm({
                    ...form,
                    endDate: event.target.value,
                  })
                }
              />

              <label>
                Assign Tasks ({form.taskIds.length})
              </label>

              <div className="sprint-task-picker">
                {availableTasks.length === 0 && (
                  <p>
                    No tasks available for this project.
                  </p>
                )}

                {availableTasks.map((task) => {
                  const assignedElsewhere = Boolean(
                    task.sprintId &&
                      task.sprintId !== editingId
                  );

                  return (
                    <label
                      key={task.id}
                      className={`sprint-task-option ${
                        assignedElsewhere
                          ? "sprint-task-disabled"
                          : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={form.taskIds.includes(
                          task.id
                        )}
                        disabled={
                          submitting ||
                          assignedElsewhere
                        }
                        onChange={() =>
                          toggleTask(task.id)
                        }
                      />

                      <span>
                        {task.title}

                        {assignedElsewhere && (
                          <small className="sprint-assigned-label">
                            Assigned to{" "}
                            {sprints.find(
                              (sprint) =>
                                sprint.id ===
                                task.sprintId
                            )?.name ??
                              "another sprint"}
                          </small>
                        )}
                      </span>
                    </label>
                  );
                })}
              </div>

              <div className="project-form-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={closeForm}
                  disabled={submitting}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="primary-btn"
                  disabled={submitting}
                >
                  {submitting && (
                    <LoaderCircle
                      size={17}
                      className="sprint-spinner"
                    />
                  )}

                  {submitting
                    ? "Saving..."
                    : editingId
                    ? "Save Changes"
                    : "Create Sprint"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
