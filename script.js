
(() => {
  "use strict";

  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => [...document.querySelectorAll(selector)];

  const STORAGE_KEY = "focusflow-v1";
  const DURATION = { focus: 25, short: 5, long: 15 };
  const CIRCUMFERENCE = 2 * Math.PI * 116;

  const todayKey = () => new Date().toLocaleDateString("en-CA");

  const safeParse = (value, fallback) => {
    try {
      return value ? JSON.parse(value) : fallback;
    } catch {
      return fallback;
    }
  };

  const state = {
    mode: "focus",
    duration: 25 * 60,
    remaining: 25 * 60,
    interval: null,
    endAt: null,
    running: false,
    selectedTaskId: null,
    sound: "off",

    data: safeParse(localStorage.getItem(STORAGE_KEY), {
      theme: "dark",
      tasks: [],
      sessions: [],
      customMinutes: 30
    })
  };

  if (
    !state.data ||
    !Array.isArray(state.data.tasks) ||
    !Array.isArray(state.data.sessions)
  ) {
    state.data = {
      theme: "dark",
      tasks: [],
      sessions: [],
      customMinutes: 30
    };
  }

  const timerDisplay = $("#timerDisplay");
  const ringProgress = $("#ringProgress");
  const startBtn = $("#startBtn");
  const audio = $("#ambientAudio");

  let toastTimeout;

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
  }

  function showToast(message) {
    const toast = $("#toast");

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(toastTimeout);

    toastTimeout = setTimeout(() => {
      toast.classList.remove("show");
    }, 2400);
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;

    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function renderTimer() {
    timerDisplay.textContent = formatTime(state.remaining);

    const ratio = state.duration
      ? state.remaining / state.duration
      : 0;

    ringProgress.style.strokeDasharray = CIRCUMFERENCE;

    ringProgress.style.strokeDashoffset =
      CIRCUMFERENCE * (1 - Math.max(0, Math.min(1, ratio)));

    document.title = state.running
      ? `${formatTime(state.remaining)} • FocusFlow`
      : "FocusFlow — Focus with intention";

    $("#timerCaption").textContent =
      state.mode === "focus"
        ? "TIME TO FOCUS"
        : "TAKE A BREATHER";

    $("#timerSubtitle").textContent = state.running
      ? "You’re in your focus zone"
      : state.remaining === state.duration
        ? "A fresh start"
        : "Every minute counts";

    $("#sessionStatus").textContent = state.running
      ? "SESSION IN PROGRESS"
      : state.remaining < state.duration
        ? "SESSION PAUSED"
        : "READY WHEN YOU ARE";

    startBtn.innerHTML = state.running
      ? "<span>Ⅱ</span> Pause session"
      : `<span>▶</span> ${
          state.remaining < state.duration
            ? "Resume session"
            : state.mode === "focus"
              ? "Start focus"
              : "Start break"
        }`;

    startBtn.setAttribute(
      "aria-label",
      state.running
        ? "Pause session"
        : "Start or resume session"
    );
  }

  function setMode(mode) {
    if (!DURATION[mode]) return;

    stopInterval();

    audio.pause();
    audio.currentTime = 0;

    state.mode = mode;
    state.duration = DURATION[mode] * 60;
    state.remaining = state.duration;
    state.endAt = null;

    $$(".mode-tab").forEach(button => {
      button.classList.toggle(
        "selected",
        button.dataset.mode === mode
      );
    });

    renderTimer();
  }

  function stopInterval() {
    if (state.interval !== null) {
      clearInterval(state.interval);
    }

    state.interval = null;
    state.running = false;
    state.endAt = null;
  }

  function tick() {
    if (!state.running || state.endAt === null) return;

    state.remaining = Math.max(
      0,
      Math.ceil((state.endAt - Date.now()) / 1000)
    );

    renderTimer();

    if (state.remaining === 0) {
      completeSession();
    }
  }

  function startTimer() {
    if (state.running) {
      state.remaining = Math.max(
        0,
        Math.ceil((state.endAt - Date.now()) / 1000)
      );

      stopInterval();

      audio.pause();

      renderTimer();
      return;
    }

    if (state.remaining <= 0) {
      state.remaining = state.duration;
    }

    state.running = true;
    state.endAt = Date.now() + state.remaining * 1000;

    state.interval = setInterval(tick, 250);

    renderTimer();

    if (state.sound === "music") {
      playAmbient();
    }
  }

  function completeSession() {
    stopInterval();

    state.remaining = 0;

    if (state.mode === "focus") {
      const now = new Date();

      state.data.sessions.push({
        date: todayKey(),
        minutes: Math.round(state.duration / 60),
        completedAt: now.toISOString(),
        taskId: state.selectedTaskId
      });

      persist();
      renderStats();

      showToast("Focus session complete. Beautiful work!");
    } else {
      showToast("Break complete. Ready for another round?");
    }

    audio.pause();
    audio.currentTime = 0;

    renderTimer();

    $("#sessionStatus").textContent = "SESSION COMPLETE";

    startBtn.innerHTML = '<span>↻</span> Start again';
  }

  function resetTimer() {
    stopInterval();

    state.remaining = state.duration;

    audio.pause();
    audio.currentTime = 0;

    renderTimer();
  }

  function skipSession() {
    stopInterval();

    audio.pause();
    audio.currentTime = 0;

    if (state.mode === "focus") {
      setMode("short");
    } else {
      setMode("focus");
    }

    showToast("Switched to the next session.");
  }

  function renderTheme() {
    const light = state.data.theme === "light";

    document.body.classList.toggle("light", light);

    $("#themeIcon").textContent = light ? "☾" : "☼";

    $("#themeLabel").textContent = light
      ? "Dark appearance"
      : "Light appearance";
  }

  function renderTasks() {
    const list = $("#taskList");

    list.replaceChildren();

    const tasks = state.data.tasks;

    const done = tasks.filter(task => task.done).length;

    $("#taskCount").textContent = tasks.length;

    $("#taskProgressText").textContent = tasks.length
      ? `${done} of ${tasks.length} tasks completed`
      : "No tasks completed yet";

    $("#taskProgressBar").style.width = tasks.length
      ? `${done / tasks.length * 100}%`
      : "0%";

    $("#todayTasks").textContent = tasks.filter(
      task => task.done && task.completedDate === todayKey()
    ).length;

    if (!tasks.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";

      const icon = document.createElement("span");
      icon.textContent = "✧";

      const text = document.createElement("p");
      text.textContent =
        "Your task list is clear. Add one thing to begin.";

      empty.append(icon, text);
      list.append(empty);
    }

    tasks.forEach(task => {
      const item = document.createElement("div");

      item.className = `task-item${task.done ? " done" : ""}`;

      const check = document.createElement("input");

      check.type = "checkbox";
      check.className = "task-check";
      check.checked = Boolean(task.done);

      check.setAttribute(
        "aria-label",
        `Mark ${task.name} ${task.done ? "incomplete" : "complete"}`
      );

      check.addEventListener("change", () => {
        task.done = check.checked;

        task.completedDate = task.done
          ? todayKey()
          : null;

        persist();
        renderTasks();
      });

      const name = document.createElement("span");

      name.className = "task-name";
      name.textContent = task.name;

      const actions = document.createElement("div");

      actions.className = "task-actions";

      const focus = document.createElement("button");

      focus.type = "button";
      focus.textContent = "◷";
      focus.title = "Focus on this task";

      focus.setAttribute(
        "aria-label",
        `Focus on ${task.name}`
      );

      focus.addEventListener("click", () => {
        state.selectedTaskId = task.id;

        renderCurrentTask();

        $("#focus").scrollIntoView({
          behavior: "smooth",
          block: "center"
        });

        showToast("Task set as your current focus.");
      });

      const remove = document.createElement("button");

      remove.type = "button";
      remove.textContent = "×";
      remove.title = "Delete task";

      remove.setAttribute(
        "aria-label",
        `Delete ${task.name}`
      );

      remove.addEventListener("click", () => {
        state.data.tasks = state.data.tasks.filter(
          entry => entry.id !== task.id
        );

        if (state.selectedTaskId === task.id) {
          state.selectedTaskId = null;
        }

        persist();

        renderTasks();
        renderCurrentTask();
      });

      actions.append(focus, remove);

      item.append(check, name, actions);

      list.append(item);
    });

    renderCurrentTask();
  }

  function renderCurrentTask() {
    const card = $("#currentTaskCard");

    const task = state.data.tasks.find(
      entry => entry.id === state.selectedTaskId
    );

    card.replaceChildren();

    const icon = document.createElement("div");

    icon.className = "task-empty-icon";
    icon.textContent = task ? "◎" : "✧";

    const body = document.createElement("div");

    const title = document.createElement("strong");

    title.textContent = task
      ? task.name
      : "No task selected";

    const sub = document.createElement("p");

    sub.textContent = task
      ? task.done
        ? "This task is completed."
        : "This is what you’re working on."
      : "Choose a task below or add a new one.";

    body.append(title, sub);

    card.append(icon, body);
  }

  function addTask(name) {
    const clean = name.trim();

    if (!clean) return;

    state.data.tasks.unshift({
      id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      name: clean,
      done: false,
      completedDate: null
    });

    persist();

    renderTasks();

    showToast("Task added to your list.");
  }

  function renderStats() {
    const sessions = state.data.sessions;

    const today = sessions.filter(
      session => session.date === todayKey()
    );

    const minutes = today.reduce(
      (sum, session) => sum + Number(session.minutes || 0),
      0
    );

    $("#todayMinutes").innerHTML =
      `${minutes}<span> min</span>`;

    $("#todaySessions").textContent = today.length;

    const week = getWeekDays();

    const counts = week.map(day =>
      sessions
        .filter(session => session.date === day.key)
        .reduce(
          (sum, session) => sum + Number(session.minutes || 0),
          0
        )
    );

    const total = counts.reduce((a, b) => a + b, 0);

    $("#weekTotal").textContent = `${total} min focused`;

    const bars = $("#weekBars");

    bars.replaceChildren();

    const max = Math.max(25, ...counts);

    week.forEach((day, index) => {
      const wrap = document.createElement("div");

      wrap.className = `day-bar${index === 6 ? " today" : ""}`;

      const bar = document.createElement("i");

      bar.style.height =
        `${Math.max(5, counts[index] / max * 37)}px`;

      bar.title = `${day.label}: ${counts[index]} focus minutes`;

      const label = document.createElement("span");

      label.textContent = day.label;

      wrap.append(bar, label);

      bars.append(wrap);
    });
  }

  function getWeekDays() {
    const now = new Date();

    const day = now.getDay();

    const mondayOffset = day === 0 ? -6 : 1 - day;

    const monday = new Date(now);

    monday.setDate(now.getDate() + mondayOffset);

    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date(monday);

      date.setDate(monday.getDate() + i);

      return {
        key: date.toLocaleDateString("en-CA"),
        label: date.toLocaleDateString(undefined, {
          weekday: "short"
        })
      };
    });
  }

  // FOCUS MUSIC: ONLY ONE SONG
  function setSound(sound) {
    state.sound = sound;

    $$(".sound-option").forEach(button => {
      button.classList.toggle(
        "active",
        button.dataset.sound === sound
      );
    });

    if (sound === "off") {
      audio.pause();
      audio.currentTime = 0;

      $("#soundStatus").textContent = "Quiet mode selected";

      return;
    }

    if (sound === "music") {
      audio.src = "./audio/focus-music.mp3";
      audio.load();

      audio.volume = Number($("#volume").value) / 100;

      $("#soundStatus").textContent = "Focus music selected";

      if (state.running) {
        playAmbient();
      } else {
        showToast(
          "Focus music selected. Start your session to play."
        );
      }
    }
  }

  function playAmbient() {
    if (state.sound !== "music") return;

    audio.volume = Number($("#volume").value) / 100;

    audio.play().catch(error => {
      console.error("Focus music playback error:", error);

      showToast(
        "Unable to play focus music. Check audio/focus-music.mp3."
      );
    });
  }

  // EVENTS

  $$(".mode-tab").forEach(button => {
    button.addEventListener("click", () => {
      setMode(button.dataset.mode);
    });
  });

  startBtn.addEventListener("click", startTimer);

  $("#resetBtn").addEventListener("click", resetTimer);

  $("#skipBtn").addEventListener("click", skipSession);

  $("#themeToggle").addEventListener("click", () => {
    state.data.theme =
      state.data.theme === "light" ? "dark" : "light";

    persist();
    renderTheme();
  });

  $("#customBtn").addEventListener("click", () => {
    $("#customMinutes").value =
      state.data.customMinutes || 30;

    $("#customDialog").showModal();
  });

  $("#customForm").addEventListener("submit", event => {
    if (
      event.submitter &&
      event.submitter.value === "cancel"
    ) {
      return;
    }

    event.preventDefault();

    const minutes = Number($("#customMinutes").value);

    if (
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 240
    ) {
      showToast(
        "Choose a duration from 1 to 240 minutes."
      );

      return;
    }

    stopInterval();

    audio.pause();
    audio.currentTime = 0;

    state.mode = "focus";
    state.duration = minutes * 60;
    state.remaining = state.duration;

    state.data.customMinutes = minutes;

    persist();

    $$(".mode-tab").forEach(button => {
      button.classList.remove("selected");
    });

    $("#customDialog").close();

    renderTimer();

    showToast(
      `Custom ${minutes}-minute focus session is ready.`
    );
  });

  $("#addTaskBtn").addEventListener("click", () => {
    $("#taskForm").hidden = false;
    $("#taskInput").focus();
  });

  $("#cancelTaskBtn").addEventListener("click", () => {
    $("#taskForm").hidden = true;
    $("#taskInput").value = "";
  });

  $("#taskForm").addEventListener("submit", event => {
    event.preventDefault();

    addTask($("#taskInput").value);

    $("#taskInput").value = "";
    $("#taskForm").hidden = true;
  });

  $$(".sound-option").forEach(button => {
    button.addEventListener("click", () => {
      setSound(button.dataset.sound);
    });
  });

  $("#volume").addEventListener("input", () => {
    audio.volume = Number($("#volume").value) / 100;
  });

  // HANDLE TAB VISIBILITY
  document.addEventListener("visibilitychange", () => {
    if (state.running) tick();
  });

  window.addEventListener("beforeunload", () => {
    if (state.running) {
      state.remaining = Math.max(
        0,
        Math.ceil((state.endAt - Date.now()) / 1000)
      );
    }
  });

  // INITIALIZE
  const now = new Date();

  $("#todayLabel").textContent =
    now.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long"
    }).toUpperCase();

  $("#dateText").textContent =
    now.toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "numeric"
    });

  renderTheme();
  renderTimer();
  renderTasks();
  renderStats();

})();
