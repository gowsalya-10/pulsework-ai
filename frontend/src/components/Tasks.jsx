import axios from "axios";
import { useEffect, useMemo, useState } from "react";

const API_URL = "/api/tasks";
const filters = ["All", "To do", "Doing", "Done"];
const statuses = ["todo", "doing", "done"];
const priorities = ["low", "medium", "high"];

const getTaskId = (task) => task._id || task.id;

const getStatus = (status) => {
  const value = String(status || "todo").toLowerCase();
  if (value === "done" || value === "complete" || value === "completed") {
    return "done";
  }
  if (value === "doing" || value === "in-progress" || value === "in_progress") {
    return "doing";
  }
  return "todo";
};
const formatDueDate = (date) => {
  if (!date) {
    return "No due date";
  }

  const parsedDate = new Date(`${String(date).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(parsedDate.getTime())) {
    return "No due date";
  }

  return `Due ${parsedDate.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
  })}`;
};

const Tasks = ({ userEmail, onLogout }) => {
  const [taskData, setTaskData] = useState({ workspaceId: "", tasks: [], error: "" });
  const [workspaces, setWorkspaces] = useState([]);
  const [selectedWorkspaceId, setSelectedWorkspaceId] = useState("");
  const [page, setPage] = useState("dashboard");
  const [selectedSection, setSelectedSection] = useState("Tasks");
  const [selectedTask, setSelectedTask] = useState(null);
  const [activeFilter, setActiveFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [workspaceLoading, setWorkspaceLoading] = useState(true);
  const [workspaceFormOpen, setWorkspaceFormOpen] = useState(false);
  const [workspaceError, setWorkspaceError] = useState("");
  const [createError, setCreateError] = useState("");
  const [notice, setNotice] = useState("");
  const [title, setTitle] = useState("");
  const [titleError, setTitleError] = useState("");
  const [saving, setSaving] = useState(false);
  const [workspaceName, setWorkspaceName] = useState("");
  const [workspaceSaving, setWorkspaceSaving] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [attachmentMessage, setAttachmentMessage] = useState("");
  const [summaryMessage, setSummaryMessage] = useState("");
  const [documentMessage, setDocumentMessage] = useState("");
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [question, setQuestion] = useState("");
  const [questionLoading, setQuestionLoading] = useState(false);
  const selectedWorkspace = workspaces.find(
    (workspace) => workspace._id === selectedWorkspaceId
  );
  const canCreateTasks = ["owner", "admin"].includes(selectedWorkspace?.role);
  const tasks = useMemo(
    () => taskData.workspaceId === selectedWorkspaceId ? taskData.tasks : [],
    [selectedWorkspaceId, taskData]
  );
  const loading = Boolean(selectedWorkspaceId && taskData.workspaceId !== selectedWorkspaceId);
  const loadError = taskData.workspaceId === selectedWorkspaceId ? taskData.error : "";

  useEffect(() => {
    let active = true;

    axios.get("/api/workspaces")
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new Error("The workspaces API returned an unexpected response.");
        }
        if (active) {
          setWorkspaces(response.data);
          setSelectedWorkspaceId((currentId) => (
            response.data.some((workspace) => workspace._id === currentId)
              ? currentId
              : response.data[0]?._id || ""
          ));
          setWorkspaceError("");
        }
      })
      .catch((error) => {
        console.error("Error fetching workspaces:", error);
        if (active) {
          setWorkspaceError(
            error.response?.data?.message || "Unable to load workspaces. Check that the API is running."
          );
        }
      })
      .finally(() => {
        if (active) {
          setWorkspaceLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    if (!selectedWorkspaceId) {
      return () => {
        active = false;
      };
    }

    axios.get(API_URL, { params: { workspaceId: selectedWorkspaceId } })
      .then((response) => {
        if (!Array.isArray(response.data)) {
          throw new Error("The tasks API returned an unexpected response.");
        }
        if (active) {
          setTaskData({
            workspaceId: selectedWorkspaceId,
            tasks: response.data,
            error: "",
          });
        }
      })
      .catch((error) => {
        console.error("Error fetching tasks:", error);
        if (active) {
          setTaskData({
            workspaceId: selectedWorkspaceId,
            tasks: [],
            error: error.response?.data?.message
              || "Unable to load tasks. Check that the API is running.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [selectedWorkspaceId]);

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesStatus = activeFilter === "All"
        || getStatus(task.status) === activeFilter.toLowerCase().replace(" ", "");
      const matchesSearch = !query
        || [
          task.title,
          task.description,
          task.status,
          task.priority,
          task.owner,
        ].some((value) => String(value || "").toLowerCase().includes(query));
      return matchesStatus && matchesSearch;
    });
  }, [activeFilter, search, tasks]);

  const openCreateTask = () => {
    if (!canCreateTasks) {
      setNotice("Only workspace owners or admins can create tasks.");
      return;
    }

    setTitle("");
    setTitleError("");
    setCreateError("");
    setPage("create");
  };

  const handleCreateWorkspace = (event) => {
    event.preventDefault();
    const name = workspaceName.trim();
    if (!name || name.length > 100) {
      setWorkspaceError("Workspace name must be between 1 and 100 characters.");
      return;
    }

    setWorkspaceError("");
    setWorkspaceSaving(true);
    return axios.post("/api/workspaces/addWorkspace", { content: { name } })
      .then(({ data }) => {
        const createdWorkspace = data.result;
        if (!createdWorkspace?._id) {
          throw new Error("The workspace API returned an unexpected response.");
        }

        setWorkspaces((current) => [
          ...current,
          { ...createdWorkspace, role: data.mapping?.role || "admin" },
        ]);
        setSelectedWorkspaceId(createdWorkspace._id);
        setWorkspaceName("");
        setWorkspaceFormOpen(false);
      })
      .catch((error) => {
        console.error("Error creating workspace:", error);
        setWorkspaceError(
          error.response?.data?.message || "Unable to create the workspace. Please try again."
        );
      })
      .finally(() => {
        setWorkspaceSaving(false);
      });
  };

  const workspaceCreateForm = (
    <section className="workspace-empty-state">
      <h2>{workspaces.length > 0 ? "Create a new workspace" : "Create a workspace"}</h2>
      <p>
        {workspaces.length > 0
          ? "Create another workspace for a different team or project."
          : "Create a workspace before adding tasks."}
      </p>
      <form className="workspace-create-form" onSubmit={handleCreateWorkspace}>
        <label className="workspace-create-field" htmlFor="workspace-name">
          Workspace name
          <input
            id="workspace-name"
            type="text"
            value={workspaceName}
            onChange={(event) => {
              setWorkspaceName(event.target.value);
              setWorkspaceError("");
            }}
            maxLength={100}
            required
          />
        </label>
        <div className="workspace-create-actions">
          {workspaces.length > 0 && (
            <button
              className="text-button"
              type="button"
              onClick={() => {
                setWorkspaceFormOpen(false);
                setWorkspaceName("");
                setWorkspaceError("");
              }}
            >
              Cancel
            </button>
          )}
          <button className="primary-button" type="submit" disabled={workspaceSaving}>
            {workspaceSaving ? "Creating..." : "Create workspace"}
          </button>
        </div>
      </form>
    </section>
  );

  const handleCreateTask = (event) => {
    event.preventDefault();
    if (!selectedWorkspaceId || !canCreateTasks) {
      setCreateError("Only workspace owners or admins can create tasks.");
      return;
    }

    const form = event.currentTarget;
    const formData = new FormData(form);
    const taskTitle = String(formData.get("title") || "").trim();

    if (taskTitle.length < 3 || taskTitle.length > 120) {
      setTitleError("Title must be 3-120 characters");
      return;
    }

    setTitleError("");
    setCreateError("");
    setSaving(true);

    const formValues = Object.fromEntries(formData.entries());
    return axios.post(API_URL, {
      title: taskTitle,
      description: String(formValues.description || "").trim(),
      status: formValues.status,
      priority: formValues.priority,
      dueDate: formValues.dueDate || null,
      workspaceId: selectedWorkspaceId,
    })
      .then((response) => {
        const createdTask = response.data;
        setTaskData((current) => ({
          ...current,
          tasks: [createdTask, ...current.tasks],
        }));
        setSelectedTask(createdTask);
        setPage("dashboard");
      })
      .catch((error) => {
        console.error("Error creating task:", error);
        const status = error.response?.status;
        const serverMessage = error.response?.data?.error || error.response?.data?.message;

        if (status === 401) {
          setCreateError("Your session has expired. Log in again, then retry.");
        } else if ((status === 400 || status === 403) && serverMessage) {
          setCreateError(serverMessage);
        } else if (!error.response) {
          setCreateError("Cannot reach the task service. Check that the API is running.");
        } else if (status >= 500) {
          const detail = import.meta.env.DEV && serverMessage ? `: ${serverMessage}` : "";
          setCreateError(`The task service returned an error (HTTP ${status})${detail}.`);
        } else {
          setCreateError(`The task service could not save this task (HTTP ${status}). Please try again.`);
        }
      })
      .finally(() => {
        setSaving(false);
      });
  };

  const selectTask = (task) => {
    setSelectedTask(task);
    setAttachments([]);
    setAttachmentMessage("");
    setSummaryMessage("");
    setDocumentMessage("");
    setQuestion("");
    setPage("detail");
  };

  const summarizeTask = () => {
    setSummaryLoading(true);
    setSummaryMessage("");
    return axios.post(`/api/ai/tasks/${getTaskId(selectedTask)}/analyze`)
      .then(({ data }) => setSummaryMessage(data.result))
      .catch((error) => {
        setSummaryMessage(
          error.response?.data?.message || "Unable to summarize this task. Please try again."
        );
      })
      .finally(() => setSummaryLoading(false));
  };

  const askTaskQuestion = (event) => {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt) {
      return;
    }

    setQuestionLoading(true);
    setDocumentMessage("");
    return axios.post(`/api/ai/tasks/${getTaskId(selectedTask)}/ask`, { question: prompt })
      .then(({ data }) => setDocumentMessage(data.result))
      .catch((error) => {
        setDocumentMessage(
          error.response?.data?.message || "Unable to answer that question. Please try again."
        );
      })
      .finally(() => setQuestionLoading(false));
  };

  const addAttachments = (files) => {
    const validFiles = Array.from(files).filter((file) =>
      ["image/png", "image/jpeg"].includes(file.type) && file.size <= 5 * 1024 * 1024
    );
    if (validFiles.length !== files.length) {
      setAttachmentMessage("Only PNG or JPG files up to 5 MB can be attached.");
    } else {
      setAttachmentMessage("");
    }
    setAttachments((currentFiles) => [...currentFiles, ...validFiles]);
  };

  const selectSidebarItem = (item) => {
    setSelectedSection(item);
    setNotice("");
    if (item === "Tasks") {
      setPage("dashboard");
    }
  };

  const handleLogout = () => {
    return Promise.resolve()
      .then(onLogout)
      .catch((error) => {
        console.error("Could not log out:", error);
        setNotice("Unable to log out. Please try again.");
      });
  };

  if (page === "create") {
    return (
      <div className="app-frame subpage-frame">
        <header className="subpage-header">
          <strong className="brand-name">PulseWorks</strong>
          <button className="text-button" type="button" onClick={() => setPage("dashboard")}>
            Back to tasks
          </button>
        </header>
        <main className="create-stage">
          <form className="create-card" onSubmit={handleCreateTask}>
            <h1>New Task</h1>
            <label htmlFor="task-title">Title</label>
            <input
              id="task-title"
              name="title"
              className={titleError ? "input-invalid" : ""}
              type="text"
              value={title}
              onChange={(event) => {
                setTitle(event.target.value);
                if (titleError) {
                  setTitleError("");
                }
              }}
              onBlur={() => {
                if (title.trim().length < 3) {
                  setTitleError("Title must be 3-120 characters");
                }
              }}
              maxLength={120}
              minLength={3}
              required
              aria-invalid={Boolean(titleError)}
              aria-describedby={titleError ? "title-error" : undefined}
            />
            {titleError && <p className="field-error" id="title-error">{titleError}</p>}

            <label htmlFor="task-description">Description</label>
            <textarea id="task-description" name="description" rows="3" />

            <div className="form-grid">
              <div>
                <label htmlFor="task-status">Status</label>
                <select id="task-status" name="status" defaultValue="todo">
                  {statuses.map((status) => (
                    <option key={status} value={status}>
                      {status === "todo" ? "To do" : status === "doing" ? "Doing" : "Done"}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="task-priority">Priority</label>
                <select id="task-priority" name="priority" defaultValue="medium">
                  {priorities.map((priority) => (
                    <option key={priority} value={priority}>
                      {priority[0].toUpperCase() + priority.slice(1)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="task-due-date">Due date</label>
                <input id="task-due-date" name="dueDate" type="date" />
              </div>
            </div>

            {createError && <p className="form-error" role="alert">{createError}</p>}
            <div className="create-actions">
              <button className="text-button" type="button" onClick={() => setPage("dashboard")}>
                Cancel
              </button>
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Saving..." : "Save task"}
              </button>
            </div>
          </form>
        </main>
      </div>
    );
  }

  if (page === "detail" && selectedTask) {
    return (
      <div className="app-frame subpage-frame">
        <header className="subpage-header">
          <strong className="brand-name">PulseWorks</strong>
          <button className="text-button" type="button" onClick={() => setPage("dashboard")}>
            Back to tasks
          </button>
        </header>
        <main className="detail-layout">
          <section className="detail-main">
            <h1>{selectedTask.title}</h1>
            <div className="detail-tags">
              <span className={`status-tag status-${getStatus(selectedTask.status)}`}>
                {getStatus(selectedTask.status) === "todo"
                  ? "To do"
                  : getStatus(selectedTask.status)}
              </span>
              <span className={`priority-tag priority-${selectedTask.priority || "medium"}`}>
                {selectedTask.priority || "medium"}
              </span>
            </div>
            <p className="description-panel">
              {selectedTask.description || "No description has been added to this task."}
            </p>

            <section className="attachments-section">
              <h2>Attachments</h2>
              {attachments.map((file, index) => (
                <div className="attachment-row" key={`${file.name}-${index}`}>
                  <span>{file.name} <small>{(file.size / (1024 * 1024)).toFixed(2)} MB</small></span>
                  <button
                    className="remove-attachment"
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => setAttachments((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  >
                    x
                  </button>
                </div>
              ))}
              <label
                className="drop-area"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  addAttachments(event.dataTransfer.files);
                }}
              >
                <input
                  type="file"
                  accept="image/png,image/jpeg"
                  multiple
                  onChange={(event) => addAttachments(event.target.files)}
                />
                Drop PNG / JPG here (max 5 MB) or browse
              </label>
              {attachmentMessage && <p className="field-error" role="alert">{attachmentMessage}</p>}
            </section>
          </section>

          <aside className="detail-assist">
            <section className="assistant-card">
              <h2>AI summary</h2>
              <p>Summarize this task using its details.</p>
              <button
                className="primary-button"
                type="button"
                onClick={summarizeTask}
                disabled={summaryLoading}
              >
                {summaryLoading ? "Analyzing..." : "Summarise"}
              </button>
              <p role="status">{summaryMessage || selectedTask.description || "No task description is available to summarize."}</p>
            </section>
            <section className="assistant-card question-card">
              <h2>Ask about this task</h2>
              <p>Answers use this task's title, description, status, priority, and due date.</p>
              <form onSubmit={askTaskQuestion}>
                <input
                  aria-label="Question about this task"
                  placeholder="Ask a question"
                  value={question}
                  onChange={(event) => setQuestion(event.target.value)}
                  maxLength={1000}
                  required
                />
                <button className="primary-button" type="submit" disabled={questionLoading}>
                  {questionLoading ? "Asking..." : "Ask"}
                </button>
              </form>
              <p className="answer-placeholder" role="status">
                {documentMessage || "Ask a question about this task's details."}
              </p>
            </section>
          </aside>
        </main>
      </div>
    );
  }

  return (
    <div className="app-frame dashboard-frame">
      <div className="system-banner">
        <span>SystemBanner:</span> PulseWorks AI&nbsp; | &nbsp;development
      </div>
      <header className={`dashboard-header${selectedSection === "Tasks" ? "" : " search-hidden"}`}>
        <strong className="brand-name">PulseWorks</strong>
        {selectedSection === "Tasks" && (
          <input
            className="dashboard-search"
            type="search"
            placeholder="Search tasks"
            aria-label="Search tasks"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        )}
        <button className="header-icon" type="button" aria-label="Notifications">□</button>
        <button className="user-avatar" type="button" onClick={handleLogout} aria-label={`Log out ${userEmail}`}>
          {userEmail.charAt(0).toUpperCase()}
        </button>
      </header>

      <div className={`dashboard-layout${selectedSection === "Tasks" ? "" : " section-layout"}`}>
        <aside className="sidebar" aria-label="Workspace navigation">
          {["Tasks", "Analytics", "Settings", "Admin"].map((item) => (
            <button
              key={item}
              className={`sidebar-link${item === selectedSection ? " active" : ""}`}
              type="button"
              onClick={() => selectSidebarItem(item)}
            >
              {item}
            </button>
          ))}
        </aside>

        {selectedSection === "Tasks" ? (
          <>
            <main className="tasks-content">
              <div className="tasks-heading">
                <div className="tasks-heading-main">
                  <h1>Tasks</h1>
                  {workspaces.length > 0 && (
                    <div className="workspace-controls">
                      <label className="workspace-picker" htmlFor="active-workspace">
                        Workspace
                        <select
                          id="active-workspace"
                          value={selectedWorkspaceId}
                          onChange={(event) => {
                            setSelectedWorkspaceId(event.target.value);
                            setSelectedTask(null);
                            setPage("dashboard");
                            setNotice("");
                          }}
                        >
                          {workspaces.map((workspace) => (
                            <option key={workspace._id} value={workspace._id}>
                              {workspace.name} ({workspace.role})
                            </option>
                          ))}
                        </select>
                      </label>
                      {!workspaceFormOpen && (
                        <button
                          className="text-button new-workspace-button"
                          type="button"
                          onClick={() => {
                            setWorkspaceName("");
                            setWorkspaceError("");
                            setWorkspaceFormOpen(true);
                          }}
                        >
                          + New workspace
                        </button>
                      )}
                    </div>
                  )}
                </div>
                <button
                  className="primary-button new-task-button"
                  type="button"
                  onClick={openCreateTask}
                  disabled={!selectedWorkspaceId || !canCreateTasks}
                  title={!canCreateTasks
                    ? "Only workspace owners or admins can create tasks."
                    : undefined}
                >
                  +&nbsp; New Task
                </button>
              </div>
              {workspaceError && <p className="form-error" role="alert">{workspaceError}</p>}
              {workspaceLoading ? (
                <p className="empty-message">Loading workspaces...</p>
              ) : workspaces.length === 0 ? (
                workspaceCreateForm
              ) : (
                <>
                  {workspaceFormOpen && workspaceCreateForm}
                  {!canCreateTasks && (
                    <p className="workspace-permission-note" role="status">
                      Only workspace owners or admins can create tasks.
                    </p>
                  )}
                  <div className="filter-row" aria-label="Filter tasks">
                    {filters.map((filter) => (
                      <button
                        key={filter}
                        className={`filter-chip${activeFilter === filter ? " active" : ""}`}
                        type="button"
                        aria-pressed={activeFilter === filter}
                        onClick={() => setActiveFilter(filter)}
                      >
                        {filter}
                      </button>
                    ))}
                  </div>

                  {notice && <p className="notice-message" role="status">{notice}</p>}
                  {loadError && <p className="form-error" role="alert">{loadError}</p>}
                  {loading ? (
                    <p className="empty-message">Loading tasks...</p>
                  ) : visibleTasks.length === 0 ? (
                    <p className="empty-message">
                      {search.trim() || activeFilter !== "All"
                        ? "No tasks match your search or selected filter."
                        : "No tasks found. Create a task to get started."}
                    </p>
                  ) : (
                    <div className="task-grid">
                      {visibleTasks.map((task) => (
                        <button
                          className="task-card"
                          key={getTaskId(task)}
                          type="button"
                          onClick={() => selectTask(task)}
                        >
                          <strong>{task.title}</strong>
                          <span className="task-card-tags">
                            <span className={`status-tag status-${getStatus(task.status)}`}>
                              {getStatus(task.status) === "todo" ? "To do" : getStatus(task.status)}
                            </span>
                            <span className={`priority-tag priority-${task.priority || "medium"}`}>
                              {task.priority || "medium"}
                            </span>
                          </span>
                          <small>{formatDueDate(task.dueDate)}</small>
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </main>

            <aside className="activity-feed">
              <h2>Activity feed</h2>
              {tasks.slice(0, 5).map((task) => (
                <div className="activity-item" key={getTaskId(task)}>
                  <span className="activity-avatar">{String(task.owner || "P").charAt(0).toUpperCase()}</span>
                  <div>
                    <strong>{task.title}</strong>
                    <span>Task in your workspace</span>
                  </div>
                </div>
              ))}
              {tasks.length === 0 && <p className="activity-empty">Activity will appear here.</p>}
            </aside>
          </>
        ) : (
          <main className="section-content">
            <h1>{selectedSection}</h1>
            <p className="notice-message">{selectedSection} is not available yet.</p>
          </main>
        )}
      </div>
    </div>
  );
};

export default Tasks;
