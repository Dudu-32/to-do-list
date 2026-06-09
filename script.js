const STORAGE_KEY = "todo-tasks";

const taskInput = document.getElementById("taskInput");
const taskTime = document.getElementById("taskTime");
const taskTimeTrigger = document.getElementById("taskTimeTrigger");
const datetimeWrap = document.getElementById("datetimeWrap");
const datetimePicker = document.getElementById("datetimePicker");
const pickerDate = document.getElementById("pickerDate");
const pickerHour = document.getElementById("pickerHour");
const pickerMinute = document.getElementById("pickerMinute");
const pickerConfirm = document.getElementById("pickerConfirm");
const addBtn = document.getElementById("addBtn");
const taskList = document.getElementById("taskList");
const taskDoneCount = document.getElementById("taskDoneCount");
const taskTotalCount = document.getElementById("taskTotalCount");
const progressFill = document.getElementById("progressFill");
const progressBar = document.getElementById("progressBar");

/** @type {{ id: string, text: string, done: boolean, dueAt?: string }[]} */
let tasks = [];

function pad2(n) {
  return String(n).padStart(2, "0");
}

function formatTriggerLabel(isoLocal) {
  if (!isoLocal) return "Datum i vreme";
  const d = new Date(isoLocal);
  if (!isFinite(d.getTime())) return "Datum i vreme";
  return d.toLocaleString("sr-Latn-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function syncPickerFromIso(isoLocal) {
  const base = isoLocal ? new Date(isoLocal) : new Date();
  const valid = isFinite(base.getTime()) ? base : new Date();
  pickerDate.value = `${valid.getFullYear()}-${pad2(valid.getMonth() + 1)}-${pad2(valid.getDate())}`;
  pickerHour.value = String(valid.getHours());
  pickerMinute.value = String(valid.getMinutes());
}

function setDatetimeOpen(open) {
  datetimePicker.hidden = !open;
  taskTimeTrigger.classList.toggle("is-open", open);
  taskTimeTrigger.setAttribute("aria-expanded", open ? "true" : "false");
}

function clampTimeInput(input, max) {
  let n = Number(input.value);
  if (!Number.isFinite(n)) n = 0;
  n = Math.min(max, Math.max(0, Math.round(n)));
  input.value = String(n);
  return n;
}

function initDatetimePicker() {
  if (!pickerHour || !pickerMinute) return;

  for (const input of [pickerHour, pickerMinute]) {
    input.addEventListener("change", () => {
      clampTimeInput(input, input === pickerHour ? 23 : 59);
    });
    input.addEventListener("blur", () => {
      clampTimeInput(input, input === pickerHour ? 23 : 59);
    });
  }

  taskTimeTrigger.addEventListener("click", (e) => {
    e.stopPropagation();
    const willOpen = datetimePicker.hidden;
    if (willOpen) syncPickerFromIso(taskTime.value);
    setDatetimeOpen(willOpen);
  });

  pickerConfirm.addEventListener("click", () => {
    if (!pickerDate.value) {
      pickerDate.focus();
      return;
    }
    const h = clampTimeInput(pickerHour, 23);
    const m = clampTimeInput(pickerMinute, 59);
    const iso = `${pickerDate.value}T${pad2(h)}:${pad2(m)}`;
    taskTime.value = iso;
    taskTimeTrigger.textContent = formatTriggerLabel(iso);
    setDatetimeOpen(false);
  });

  document.addEventListener("click", (e) => {
    if (datetimePicker.hidden) return;
    if (datetimeWrap.contains(e.target)) return;
    setDatetimeOpen(false);
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !datetimePicker.hidden) setDatetimeOpen(false);
  });
}

/** Vrednost iz datetime-local (npr. "2026-05-19T18:00") → čitljiv datum na srpskom latinici */
function formatTaskDue(isoLocal) {
  if (!isoLocal || !String(isoLocal).trim()) return "";
  const d = new Date(isoLocal);
  if (!isFinite(d.getTime())) return "";
  return d.toLocaleString("sr-Latn-RS", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function loadTasks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    tasks = Array.isArray(parsed) ? parsed : [];
  } catch {
    tasks = [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function updateProgress() {
  const total = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  if (taskDoneCount) taskDoneCount.textContent = String(done);
  if (taskTotalCount) taskTotalCount.textContent = String(total);
  if (progressFill) progressFill.style.width = `${percent}%`;
  if (progressBar) {
    progressBar.setAttribute("aria-valuenow", String(percent));
    progressBar.setAttribute("aria-valuetext", `${done} od ${total} završeno`);
  }
}

function renderTasks() {
  taskList.innerHTML = "";

  for (const task of tasks) {
    const li = document.createElement("li");
    li.className = "task-item";
    if (task.done) li.classList.add("task-done");
    li.dataset.taskId = task.id;

    function toggleDone() {
      task.done = !task.done;
      saveTasks();
      renderTasks();
    }

    const check = document.createElement("input");
    check.type = "checkbox";
    check.className = "task-check";
    check.checked = Boolean(task.done);
    check.title = "Označi kao završeno";
    check.setAttribute("aria-label", `Završeno: ${task.text}`);
    check.addEventListener("change", () => {
      task.done = check.checked;
      saveTasks();
      renderTasks();
    });
    li.appendChild(check);

    const dueLabel = formatTaskDue(task.dueAt || "");
    if (dueLabel) {
      const dueSpan = document.createElement("span");
      dueSpan.className = "task-due";
      dueSpan.textContent = dueLabel;
      dueSpan.title = "Klikni da prebaciš završeno / nije završeno";
      dueSpan.addEventListener("click", toggleDone);
      li.appendChild(dueSpan);
    }

    const span = document.createElement("span");
    span.className = "task-text";
    span.textContent = task.text;
    span.title = "Klikni da prebaciš završeno / nije završeno";
    span.addEventListener("click", toggleDone);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "edit-btn";
    editBtn.setAttribute("aria-label", `Izmeni: ${task.text}`);
    editBtn.textContent = "✎";
    editBtn.addEventListener("click", () => {
      const next = window.prompt("Izmeni zadatak:", task.text);
      if (next === null) return;
      const trimmed = next.trim();
      if (!trimmed) return;
      task.text = trimmed;
      saveTasks();
      renderTasks();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "delete-btn";
    delBtn.setAttribute("aria-label", `Obriši: ${task.text}`);
    delBtn.textContent = "🗑";
    delBtn.addEventListener("click", () => {
      tasks = tasks.filter((t) => t.id !== task.id);
      saveTasks();
      renderTasks();
    });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    li.appendChild(span);
    li.appendChild(actions);
    taskList.appendChild(li);
  }

  updateProgress();
}

function addTask() {
  const text = taskInput.value.trim();

  if (text === "") {
    taskInput.focus();
    return;
  }

  const dueRaw = taskTime && taskTime.value ? taskTime.value.trim() : "";
  tasks.push({
    id: crypto.randomUUID(),
    text,
    done: false,
    ...(dueRaw ? { dueAt: dueRaw } : {}),
  });

  saveTasks();
  renderTasks();

  if (taskTime) taskTime.value = "";
  if (taskTimeTrigger) taskTimeTrigger.textContent = "Datum i vreme";
  setDatetimeOpen(false);
  taskInput.value = "";
  taskInput.focus();
}

addBtn.addEventListener("click", addTask);

taskInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    addTask();
  }
});

initDatetimePicker();
loadTasks();
renderTasks();


const audio = document.getElementById("audio");
const playPause = document.getElementById("playPause");
const timeLabel = document.getElementById("timeLabel");
const seek = document.getElementById("seek");
const playerToggle = document.getElementById("playerToggle");
const playerText = document.getElementById("playerText");
const musicBar = document.getElementById("musicBar");
const muteToggle = document.getElementById("muteToggle");
const muteIcon = document.getElementById("muteIcon");
const playerMenuBtn = document.getElementById("playerMenuBtn");
const playerMenu = document.getElementById("playerMenu");
const menuDownload = document.getElementById("menuDownload");
const menuPlaybackSpeed = document.getElementById("menuPlaybackSpeed");
const speedSubmenu = document.getElementById("speedSubmenu");
const speedBtns = document.querySelectorAll("#speedSubmenu .speed-btn");

/** Kad je false, plejer je "OFF" — ne pušta muziku dok ne klikneš na status */
let playerOn = false;

function fmt(t) {
  if (!isFinite(t)) return "0:00";
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60)
    .toString()
    .padStart(2, "0");
  return `${m}:${s}`;
}

function syncSeek() {
  if (!audio.duration || !isFinite(audio.duration)) {
    seek.value = "0";
    return;
  }
  seek.value = String((audio.currentTime / audio.duration) * 100);
}

function syncMuteUi() {
  const muted = audio.muted;
  muteIcon.textContent = muted ? "🔇" : "🔊";
  muteToggle.setAttribute("aria-pressed", muted ? "true" : "false");
  muteToggle.setAttribute(
    "aria-label",
    muted ? "Uključi zvuk" : "Isključi zvuk"
  );
}

function setSpeedSubmenuOpen(open) {
  if (!speedSubmenu || !menuPlaybackSpeed) return;
  speedSubmenu.hidden = !open;
  menuPlaybackSpeed.setAttribute("aria-expanded", open ? "true" : "false");
}

function setPlayerMenuOpen(open) {
  playerMenu.hidden = !open;
  playerMenuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  if (!open) setSpeedSubmenuOpen(false);
}

function syncSpeedButtons() {
  const r = audio.playbackRate;
  for (const btn of speedBtns) {
    btn.classList.toggle("is-active", Number(btn.dataset.rate) === r);
  }
}

function closePlayerMenu() {
  setPlayerMenuOpen(false);
}

function downloadCurrentTrack() {
  const url = audio.currentSrc || audio.src;
  if (!url) return;
  const a = document.createElement("a");
  a.href = url;
  try {
    const path = new URL(url, document.baseURI).pathname;
    const base = path.split("/").pop() || "audio.mp3";
    a.download = decodeURIComponent(base);
  } catch {
    a.download = "audio.mp3";
  }
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
  closePlayerMenu();
}

playerMenuBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  setPlayerMenuOpen(playerMenu.hidden);
});

menuDownload.addEventListener("click", () => {
  downloadCurrentTrack();
});

menuPlaybackSpeed.addEventListener("click", (e) => {
  e.stopPropagation();
  setSpeedSubmenuOpen(speedSubmenu.hidden);
});

for (const btn of speedBtns) {
  btn.addEventListener("click", (e) => {
    e.stopPropagation();
    audio.playbackRate = Number(btn.dataset.rate);
    syncSpeedButtons();
    closePlayerMenu();
  });
}

document.addEventListener("click", (e) => {
  if (!playerMenu.hidden && !playerMenu.contains(e.target) && e.target !== playerMenuBtn) {
    closePlayerMenu();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (speedSubmenu && !speedSubmenu.hidden) {
    setSpeedSubmenuOpen(false);
    menuPlaybackSpeed.focus();
    return;
  }
  if (!playerMenu.hidden) {
    closePlayerMenu();
    playerMenuBtn.focus();
  }
});

function updatePlayerToggleUi() {
  playerText.textContent = playerOn ? "Player ON" : "Player OFF";
  playerToggle.classList.toggle("player-on", playerOn);
  playerToggle.classList.toggle("player-off", !playerOn);
  musicBar.classList.toggle("is-disabled", !playerOn);
  if (!playerOn) {
    audio.pause();
    playPause.textContent = "▶";
  }
}

playerToggle.addEventListener("click", () => {
  playerOn = !playerOn;
  updatePlayerToggleUi();
});

muteToggle.addEventListener("click", () => {
  audio.muted = !audio.muted;
  syncMuteUi();
});

audio.addEventListener("volumechange", syncMuteUi);

audio.addEventListener("loadedmetadata", () => {
  timeLabel.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
  syncSeek(); /* thumb odmah na početku kad je currentTime 0 */
  syncSpeedButtons();
});

audio.addEventListener("timeupdate", () => {
  timeLabel.textContent = `${fmt(audio.currentTime)} / ${fmt(audio.duration)}`;
  syncSeek();
});

audio.addEventListener("ended", () => {
  playPause.textContent = "▶";
});

playPause.addEventListener("click", async () => {
  if (!playerOn) return;

  if (audio.paused) {
    try {
      await audio.play();
      playPause.textContent = "⏸";
    } catch {
      playPause.textContent = "▶";
    }
  } else {
    audio.pause();
    playPause.textContent = "▶";
  }
});

seek.addEventListener("input", () => {
  if (!playerOn || !audio.duration) return;
  const p = Number(seek.value) / 100;
  audio.currentTime = p * audio.duration;
});

updatePlayerToggleUi();
syncMuteUi();
syncSpeedButtons();