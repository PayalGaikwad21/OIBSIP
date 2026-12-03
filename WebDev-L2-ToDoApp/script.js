(function () {
  'use strict';

  /**
   * Storage key used to persist tasks in browser LocalStorage.
   */
  const STORAGE_KEY = 'taskflow_oibsip_tasks_v1';
  const MAX_TASK_LENGTH = 200;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  /**
   * Application state.
   * @type {{ tasks: Array<TaskItem>, editingTaskId: string | null, idCounter: number }}
   */
  const state = {
    tasks: [],
    editingTaskId: null,
    idCounter: 0
  };

  /**
   * Cached DOM references.
   */
  const dom = {
    currentDateLabel: document.getElementById('currentDateLabel'),
    completionPercent: document.getElementById('completionPercent'),
    completionProgressBar: document.getElementById('completionProgressBar'),
    completionProgressFill: document.getElementById('completionProgressFill'),
    totalCount: document.getElementById('totalCount'),
    pendingCount: document.getElementById('pendingCount'),
    completedCount: document.getElementById('completedCount'),
    pendingBadge: document.getElementById('pendingBadge'),
    completedBadge: document.getElementById('completedBadge'),
    taskForm: document.getElementById('taskForm'),
    taskInput: document.getElementById('taskInput'),
    formFeedback: document.getElementById('formFeedback'),
    pendingList: document.getElementById('pendingList'),
    completedList: document.getElementById('completedList'),
    pendingEmptyState: document.getElementById('pendingEmptyState'),
    pendingEmptyTitle: document.getElementById('pendingEmptyTitle'),
    pendingEmptyDesc: document.getElementById('pendingEmptyDesc'),
    completedEmptyState: document.getElementById('completedEmptyState'),
    clearCompletedBtn: document.getElementById('clearCompletedBtn'),
    srAnnouncer: document.getElementById('srAnnouncer')
  };

  /* ------------------------------------------------------------------------
     Utility & Security Helpers
     ------------------------------------------------------------------------ */

  /**
   * Generates a unique identifier for each task.
   * Uses crypto.randomUUID when available, with a collision-safe fallback.
   * @returns {string}
   */
  function generateTaskId() {
    if (typeof window.crypto !== 'undefined' && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    state.idCounter += 1;
    const randomPart = Math.random().toString(36).slice(2, 8);
    return 'task-' + Date.now() + '-' + state.idCounter + '-' + randomPart;
  }

  /**
   * Creates an SVG element safely using createElementNS (no innerHTML).
   * @param {Array<{tag: string, attrs: Record<string, string>}>} shapes
   * @param {string} [viewBox='0 0 24 24']
   * @returns {SVGSVGElement}
   */
  function createSvgIcon(shapes, viewBox) {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', viewBox || '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');

    for (let i = 0; i < shapes.length; i += 1) {
      const shape = shapes[i];
      const el = document.createElementNS(SVG_NS, shape.tag);
      const attrKeys = Object.keys(shape.attrs);
      for (let j = 0; j < attrKeys.length; j += 1) {
        const key = attrKeys[j];
        el.setAttribute(key, shape.attrs[key]);
      }
      svg.appendChild(el);
    }

    return svg;
  }

  /**
   * Formats an ISO timestamp into a clean human-readable date and time.
   * @param {string} isoString
   * @returns {string}
   */
  function formatTimestamp(isoString) {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
      return 'Just now';
    }
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: 'short',
        day: 'numeric',
        hour: 'numeric',
        minute: '2-digit'
      }).format(date);
    } catch (_err) {
      return date.toLocaleString();
    }
  }

  /**
   * Renders today's date in the header pill.
   */
  function renderCurrentDate() {
    if (!dom.currentDateLabel) return;
    try {
      dom.currentDateLabel.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      }).format(new Date());
    } catch (_err) {
      dom.currentDateLabel.textContent = new Date().toDateString();
    }
  }

  /**
   * Announces status updates to assistive technology.
   * @param {string} message
   */
  function announceStatus(message) {
    if (!dom.srAnnouncer) return;
    dom.srAnnouncer.textContent = '';
    window.setTimeout(function () {
      dom.srAnnouncer.textContent = message;
    }, 20);
  }

  /* ------------------------------------------------------------------------
     Validation & Normalization
     ------------------------------------------------------------------------ */

  /**
   * Validates user-entered task text for emptiness, max length, and duplicates.
   * @param {string} rawText
   * @param {string | null} [excludeTaskId=null]
   * @returns {{ valid: boolean, text: string, error: string }}
   */
  function validateTaskText(rawText, excludeTaskId) {
    const trimmed = typeof rawText === 'string' ? rawText.trim() : '';

    if (!trimmed) {
      return {
        valid: false,
        text: '',
        error: 'Please enter a task description before saving.'
      };
    }

    if (trimmed.length > MAX_TASK_LENGTH) {
      return {
        valid: false,
        text: trimmed,
        error: 'Task must be ' + MAX_TASK_LENGTH + ' characters or fewer.'
      };
    }

    const normalized = trimmed.toLowerCase();
    const isDuplicate = state.tasks.some(function (task) {
      if (excludeTaskId && task.id === excludeTaskId) {
        return false;
      }
      return task.text.trim().toLowerCase() === normalized;
    });

    if (isDuplicate) {
      return {
        valid: false,
        text: trimmed,
        error: 'A task with this exact name already exists.'
      };
    }

    return {
      valid: true,
      text: trimmed,
      error: ''
    };
  }

  /**
   * Displays or clears validation feedback on the main task composer.
   * @param {string} message
   * @param {boolean} [isError=true]
   */
  function setComposerFeedback(message, isError) {
    if (!dom.formFeedback || !dom.taskInput) return;
    dom.formFeedback.textContent = message;

    if (!message) {
      dom.formFeedback.classList.remove('is-success');
      dom.taskInput.classList.remove('is-invalid');
      dom.taskInput.removeAttribute('aria-invalid');
      return;
    }

    if (isError === false) {
      dom.formFeedback.classList.add('is-success');
      dom.taskInput.classList.remove('is-invalid');
      dom.taskInput.removeAttribute('aria-invalid');
    } else {
      dom.formFeedback.classList.remove('is-success');
      dom.taskInput.classList.add('is-invalid');
      dom.taskInput.setAttribute('aria-invalid', 'true');
    }
  }

  /* ------------------------------------------------------------------------
     LocalStorage Persistence
     ------------------------------------------------------------------------ */

  /**
   * Validates and normalizes a single parsed task record from storage.
   * @param {unknown} rawItem
   * @returns {TaskItem | null}
   */
  function sanitizeStoredTask(rawItem) {
    if (!rawItem || typeof rawItem !== 'object') {
      return null;
    }

    const text = typeof rawItem.text === 'string' ? rawItem.text.trim() : '';
    if (!text) {
      return null;
    }

    const id = typeof rawItem.id === 'string' && rawItem.id.trim()
      ? rawItem.id.trim()
      : generateTaskId();

    const createdAt = typeof rawItem.createdAt === 'string' && !Number.isNaN(Date.parse(rawItem.createdAt))
      ? rawItem.createdAt
      : new Date().toISOString();

    const completed = Boolean(rawItem.completed);

    const completedAt = completed && typeof rawItem.completedAt === 'string' && !Number.isNaN(Date.parse(rawItem.completedAt))
      ? rawItem.completedAt
      : null;

    const updatedAt = typeof rawItem.updatedAt === 'string' && !Number.isNaN(Date.parse(rawItem.updatedAt))
      ? rawItem.updatedAt
      : null;

    return {
      id: id,
      text: text.slice(0, MAX_TASK_LENGTH),
      completed: completed,
      createdAt: createdAt,
      completedAt: completedAt,
      updatedAt: updatedAt
    };
  }

  /**
   * Loads tasks safely from LocalStorage, guarding against missing or corrupt data.
   */
  function loadTasksFromStorage() {
    try {
      const serialized = window.localStorage.getItem(STORAGE_KEY);
      if (!serialized) {
        state.tasks = [];
        return;
      }

      const parsed = JSON.parse(serialized);
      if (!Array.isArray(parsed)) {
        state.tasks = [];
        return;
      }

      const seenIds = new Set();
      const validTasks = [];

      for (let i = 0; i < parsed.length; i += 1) {
        const sanitized = sanitizeStoredTask(parsed[i]);
        if (sanitized && !seenIds.has(sanitized.id)) {
          seenIds.add(sanitized.id);
          validTasks.push(sanitized);
        }
      }

      state.tasks = validTasks;
    } catch (_err) {
      // Fallback cleanly if storage is blocked or JSON is corrupted
      state.tasks = [];
    }
  }

  /**
   * Persists the current task list to LocalStorage.
   */
  function saveTasksToStorage() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
    } catch (_err) {
      setComposerFeedback('Unable to save changes to browser storage.', true);
    }
  }

  /* ------------------------------------------------------------------------
     State Mutations
     ------------------------------------------------------------------------ */

  /**
   * Adds a new pending task.
   * @param {string} text
   */
  function addTask(text) {
    const newTask = {
      id: generateTaskId(),
      text: text,
      completed: false,
      createdAt: new Date().toISOString(),
      completedAt: null,
      updatedAt: null
    };

    state.tasks.unshift(newTask);
    saveTasksToStorage();
    render();
    announceStatus('Added task: ' + newTask.text);
  }

  /**
   * Toggles a task between pending and completed.
   * @param {string} taskId
   */
  function toggleTaskCompletion(taskId) {
    const task = state.tasks.find(function (item) {
      return item.id === taskId;
    });
    if (!task) return;

    task.completed = !task.completed;
    task.completedAt = task.completed ? new Date().toISOString() : null;

    if (state.editingTaskId === taskId) {
      state.editingTaskId = null;
    }

    saveTasksToStorage();
    render();
    announceStatus(
      task.completed
        ? 'Marked "' + task.text + '" as completed.'
        : 'Moved "' + task.text + '" back to pending.'
    );
  }

  /**
   * Enters inline edit mode for a task.
   * @param {string} taskId
   */
  function startEditingTask(taskId) {
    state.editingTaskId = taskId;
    render();

    const editInput = document.querySelector('[data-edit-input-id="' + taskId + '"]');
    if (editInput) {
      editInput.focus();
      editInput.setSelectionRange(editInput.value.length, editInput.value.length);
    }
  }

  /**
   * Saves an inline edit after validating the new task text.
   * @param {string} taskId
   * @param {string} nextRawText
   * @param {HTMLElement | null} errorEl
   */
  function saveTaskEdit(taskId, nextRawText, errorEl) {
    const validation = validateTaskText(nextRawText, taskId);
    if (!validation.valid) {
      if (errorEl) {
        errorEl.textContent = validation.error;
      }
      const editInput = document.querySelector('[data-edit-input-id="' + taskId + '"]');
      if (editInput) {
        editInput.focus();
      }
      return;
    }

    const task = state.tasks.find(function (item) {
      return item.id === taskId;
    });
    if (!task) {
      state.editingTaskId = null;
      render();
      return;
    }

    if (task.text !== validation.text) {
      task.text = validation.text;
      task.updatedAt = new Date().toISOString();
      saveTasksToStorage();
      announceStatus('Updated task to: ' + task.text);
    }

    state.editingTaskId = null;
    render();
  }

  /**
   * Cancels inline editing without saving changes.
   */
  function cancelTaskEdit() {
    if (!state.editingTaskId) return;
    state.editingTaskId = null;
    render();
    announceStatus('Cancelled editing.');
  }

  /**
   * Deletes a single task by ID.
   * @param {string} taskId
   */
  function deleteTask(taskId) {
    const targetIndex = state.tasks.findIndex(function (item) {
      return item.id === taskId;
    });
    if (targetIndex === -1) return;

    const removedTask = state.tasks[targetIndex];
    state.tasks.splice(targetIndex, 1);

    if (state.editingTaskId === taskId) {
      state.editingTaskId = null;
    }

    saveTasksToStorage();
    render();
    announceStatus('Deleted task: ' + removedTask.text);
  }

  /**
   * Removes all completed tasks at once.
   */
  function clearCompletedTasks() {
    const completedCount = state.tasks.filter(function (task) {
      return task.completed;
    }).length;

    if (completedCount === 0) return;

    state.tasks = state.tasks.filter(function (task) {
      return !task.completed;
    });

    if (state.editingTaskId) {
      const stillExists = state.tasks.some(function (task) {
        return task.id === state.editingTaskId;
      });
      if (!stillExists) {
        state.editingTaskId = null;
      }
    }

    saveTasksToStorage();
    render();
    announceStatus('Cleared ' + completedCount + ' completed ' + (completedCount === 1 ? 'task.' : 'tasks.'));
  }

  /* ------------------------------------------------------------------------
     DOM Rendering (XSS-Safe via createElement & textContent)
     ------------------------------------------------------------------------ */

  /**
   * Builds a single task list item element.
   * @param {TaskItem} task
   * @returns {HTMLLIElement}
   */
  function buildTaskElement(task) {
    const isEditing = state.editingTaskId === task.id;
    const li = document.createElement('li');
    li.className = 'task-item' +
      (task.completed ? ' task-item--completed' : '') +
      (isEditing ? ' task-item--editing' : '');
    li.setAttribute('data-task-id', task.id);

    const mainDiv = document.createElement('div');
    mainDiv.className = 'task-main';

    // Completion toggle button
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'task-toggle';
    toggleBtn.setAttribute(
      'aria-label',
      task.completed
        ? 'Move "' + task.text + '" back to pending'
        : 'Mark "' + task.text + '" as completed'
    );
    toggleBtn.setAttribute('aria-pressed', String(task.completed));
    toggleBtn.appendChild(
      createSvgIcon([
        { tag: 'polyline', attrs: { points: '20 6 9 17 4 12' } }
      ])
    );
    toggleBtn.addEventListener('click', function () {
      toggleTaskCompletion(task.id);
    });

    const bodyDiv = document.createElement('div');
    bodyDiv.className = 'task-body';

    if (isEditing) {
      const editForm = document.createElement('form');
      editForm.className = 'task-edit-form';
      editForm.noValidate = true;

      const editLabel = document.createElement('label');
      editLabel.className = 'sr-only';
      editLabel.setAttribute('for', 'edit-input-' + task.id);
      editLabel.textContent = 'Edit task description';

      const editInput = document.createElement('input');
      editInput.type = 'text';
      editInput.id = 'edit-input-' + task.id;
      editInput.className = 'task-edit-input';
      editInput.value = task.text;
      editInput.maxLength = MAX_TASK_LENGTH;
      editInput.setAttribute('data-edit-input-id', task.id);

      const errorEl = document.createElement('p');
      errorEl.className = 'task-edit-error';
      errorEl.setAttribute('role', 'alert');

      const editActions = document.createElement('div');
      editActions.className = 'task-edit-actions';

      const saveBtn = document.createElement('button');
      saveBtn.type = 'submit';
      saveBtn.className = 'btn btn-sm btn-save';
      saveBtn.textContent = 'Save';

      const cancelBtn = document.createElement('button');
      cancelBtn.type = 'button';
      cancelBtn.className = 'btn btn-sm btn-cancel';
      cancelBtn.textContent = 'Cancel';

      cancelBtn.addEventListener('click', function () {
        cancelTaskEdit();
      });

      editInput.addEventListener('input', function () {
        errorEl.textContent = '';
      });

      editInput.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          event.preventDefault();
          cancelTaskEdit();
        }
      });

      editForm.addEventListener('submit', function (event) {
        event.preventDefault();
        saveTaskEdit(task.id, editInput.value, errorEl);
      });

      editActions.appendChild(saveBtn);
      editActions.appendChild(cancelBtn);
      editForm.appendChild(editLabel);
      editForm.appendChild(editInput);
      editForm.appendChild(errorEl);
      editForm.appendChild(editActions);
      bodyDiv.appendChild(editForm);
    } else {
      const textSpan = document.createElement('span');
      textSpan.className = 'task-text';
      textSpan.textContent = task.text;

      const metaDiv = document.createElement('div');
      metaDiv.className = 'task-meta';

      const createdSpan = document.createElement('span');
      createdSpan.textContent = 'Created ' + formatTimestamp(task.createdAt);
      metaDiv.appendChild(createdSpan);

      if (task.updatedAt) {
        const editedBadge = document.createElement('span');
        editedBadge.className = 'task-badge';
        editedBadge.textContent = 'Edited';
        metaDiv.appendChild(editedBadge);
      }

      if (task.completed && task.completedAt) {
        const completedSpan = document.createElement('span');
        completedSpan.textContent = 'Done ' + formatTimestamp(task.completedAt);
        metaDiv.appendChild(completedSpan);
      }

      bodyDiv.appendChild(textSpan);
      bodyDiv.appendChild(metaDiv);
    }

    mainDiv.appendChild(toggleBtn);
    mainDiv.appendChild(bodyDiv);
    li.appendChild(mainDiv);

    // Action buttons (hidden while inline editing so Save/Cancel stay focused)
    if (!isEditing) {
      const actionsDiv = document.createElement('div');
      actionsDiv.className = 'task-actions';

      if (task.completed) {
        const restoreBtn = document.createElement('button');
        restoreBtn.type = 'button';
        restoreBtn.className = 'icon-btn icon-btn--restore';
        restoreBtn.setAttribute('aria-label', 'Move "' + task.text + '" back to pending');
        restoreBtn.title = 'Move to Pending';
        restoreBtn.appendChild(
          createSvgIcon([
            { tag: 'polyline', attrs: { points: '9 14 4 9 9 4' } },
            { tag: 'path', attrs: { d: 'M20 20v-7a4 4 0 0 0-4-4H4' } }
          ])
        );
        restoreBtn.addEventListener('click', function () {
          toggleTaskCompletion(task.id);
        });
        actionsDiv.appendChild(restoreBtn);
      }

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'icon-btn icon-btn--edit';
      editBtn.setAttribute('aria-label', 'Edit "' + task.text + '"');
      editBtn.title = 'Edit task';
      editBtn.appendChild(
        createSvgIcon([
          { tag: 'path', attrs: { d: 'M12 20h9' } },
          { tag: 'path', attrs: { d: 'M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z' } }
        ])
      );
      editBtn.addEventListener('click', function () {
        startEditingTask(task.id);
      });

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'icon-btn icon-btn--delete';
      deleteBtn.setAttribute('aria-label', 'Delete "' + task.text + '"');
      deleteBtn.title = 'Delete task';
      deleteBtn.appendChild(
        createSvgIcon([
          { tag: 'polyline', attrs: { points: '3 6 5 6 21 6' } },
          { tag: 'path', attrs: { d: 'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6' } },
          { tag: 'path', attrs: { d: 'M10 11v6' } },
          { tag: 'path', attrs: { d: 'M14 11v6' } },
          { tag: 'path', attrs: { d: 'M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2' } }
        ])
      );
      deleteBtn.addEventListener('click', function () {
        deleteTask(task.id);
      });

      actionsDiv.appendChild(editBtn);
      actionsDiv.appendChild(deleteBtn);
      li.appendChild(actionsDiv);
    }

    return li;
  }

  /**
   * Updates dashboard statistics, progress bar, empty states, and task lists.
   */
  function render() {
    const pendingTasks = [];
    const completedTasks = [];

    for (let i = 0; i < state.tasks.length; i += 1) {
      const task = state.tasks[i];
      if (task.completed) {
        completedTasks.push(task);
      } else {
        pendingTasks.push(task);
      }
    }

    const total = state.tasks.length;
    const pendingTotal = pendingTasks.length;
    const completedTotal = completedTasks.length;
    const percent = total > 0 ? Math.round((completedTotal / total) * 100) : 0;

    // Update statistics counters
    dom.totalCount.textContent = String(total);
    dom.pendingCount.textContent = String(pendingTotal);
    dom.completedCount.textContent = String(completedTotal);
    dom.pendingBadge.textContent = String(pendingTotal);
    dom.completedBadge.textContent = String(completedTotal);

    // Update progress indicator
    dom.completionPercent.textContent = percent + '%';
    dom.completionProgressBar.setAttribute('aria-valuenow', String(percent));
    dom.completionProgressFill.style.width = percent + '%';

    // Enable or disable Clear Completed button
    dom.clearCompletedBtn.disabled = completedTotal === 0;

    // Render Pending list
    dom.pendingList.replaceChildren();
    if (pendingTotal === 0) {
      dom.pendingEmptyState.hidden = false;
      if (completedTotal > 0) {
        dom.pendingEmptyTitle.textContent = 'All caught up!';
        dom.pendingEmptyDesc.textContent = 'Every task on your list is complete. Great job!';
      } else {
        dom.pendingEmptyTitle.textContent = 'No pending tasks';
        dom.pendingEmptyDesc.textContent = 'Add a task above to start organizing your workflow.';
      }
    } else {
      dom.pendingEmptyState.hidden = true;
      const pendingFragment = document.createDocumentFragment();
      for (let i = 0; i < pendingTasks.length; i += 1) {
        pendingFragment.appendChild(buildTaskElement(pendingTasks[i]));
      }
      dom.pendingList.appendChild(pendingFragment);
    }

    // Render Completed list
    dom.completedList.replaceChildren();
    if (completedTotal === 0) {
      dom.completedEmptyState.hidden = false;
    } else {
      dom.completedEmptyState.hidden = true;
      const completedFragment = document.createDocumentFragment();
      for (let i = 0; i < completedTasks.length; i += 1) {
        completedFragment.appendChild(buildTaskElement(completedTasks[i]));
      }
      dom.completedList.appendChild(completedFragment);
    }
  }

  /* ------------------------------------------------------------------------
     Event Bindings & Initialization
     ------------------------------------------------------------------------ */

  function bindEvents() {
    if (dom.taskForm) {
      dom.taskForm.addEventListener('submit', function (event) {
        event.preventDefault();
        const validation = validateTaskText(dom.taskInput.value, null);
        if (!validation.valid) {
          setComposerFeedback(validation.error, true);
          dom.taskInput.focus();
          return;
        }

        addTask(validation.text);
        dom.taskInput.value = '';
        setComposerFeedback('', false);
        dom.taskInput.focus();
      });
    }

    if (dom.taskInput) {
      dom.taskInput.addEventListener('input', function () {
        if (dom.formFeedback.textContent) {
          setComposerFeedback('', false);
        }
      });

      dom.taskInput.addEventListener('keydown', function (event) {
        if (event.key === 'Escape') {
          dom.taskInput.value = '';
          setComposerFeedback('', false);
        }
      });
    }

    if (dom.clearCompletedBtn) {
      dom.clearCompletedBtn.addEventListener('click', function () {
        clearCompletedTasks();
      });
    }
  }

  function init() {
    renderCurrentDate();
    loadTasksFromStorage();
    bindEvents();
    render();
  }

  init();
})();
