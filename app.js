const STORAGE_KEY = "studyflow.tasks.v1";

const taskForm = document.querySelector("#taskForm");
const taskInput = document.querySelector("#taskInput");
const taskDate = document.querySelector("#taskDate");
const taskList = document.querySelector("#taskList");
const emptyState = document.querySelector("#emptyState");
const filterButtons = document.querySelectorAll(".filter-btn");

let tasks = loadTasks();
let currentFilter = "all";

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function updateStats() {
  const completed = tasks.filter(task => task.completed).length;
  document.querySelector("#totalCount").textContent = tasks.length;
  document.querySelector("#doneCount").textContent = completed;
  document.querySelector("#leftCount").textContent = tasks.length - completed;
  document.querySelector("#taskCounter").textContent = `${tasks.length} задач`;
}

function formatDate(dateString) {
  if (!dateString) return "Срок не указан";
  const date = new Date(`${dateString}T00:00:00`);
  return new Intl.DateTimeFormat("ru-RU", {
    day: "numeric", month: "long", year: "numeric"
  }).format(date);
}

function renderTasks() {
  taskList.querySelectorAll(".task-item").forEach(item => item.remove());
  const visibleTasks = tasks.filter(task => {
    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "done") return task.completed;
    return true;
  });

  emptyState.hidden = visibleTasks.length > 0;
  if (visibleTasks.length === 0) {
    const message = currentFilter === "done"
      ? "Здесь пока нет выполненных заданий."
      : currentFilter === "active"
        ? "Активных заданий нет. Отличная работа!"
        : "Добавь первое задание — и начни планировать учёбу.";
    emptyState.querySelector("p").textContent = message;
  }

  visibleTasks.forEach(task => {
    const item = document.createElement("article");
    item.className = `task-item${task.completed ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.completed;
    checkbox.setAttribute("aria-label", `Отметить «${task.title}» выполненным`);
    checkbox.addEventListener("change", () => {
      task.completed = checkbox.checked;
      task.completedAt = checkbox.checked ? new Date().toISOString() : null;
      saveTasks();
      renderTasks();
      renderStudyStatistics();
    });

    const info = document.createElement("div");
    info.className = "task-info";
    const title = document.createElement("div");
    title.className = "task-title";
    title.textContent = task.title;
    const date = document.createElement("small");
    date.className = "task-date";
    date.textContent = formatDate(task.dueDate);
    info.append(title, date);

    const remove = document.createElement("button");
    remove.className = "delete-btn";
    remove.type = "button";
    remove.textContent = "×";
    remove.setAttribute("aria-label", `Удалить «${task.title}»`);
    remove.addEventListener("click", () => {
      tasks = tasks.filter(item => item.id !== task.id);
      saveTasks();
      renderTasks();
    });

    item.append(checkbox, info, remove);
    taskList.append(item);
  });

  updateStats();
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = taskInput.value.trim();
  if (!title) {
    taskInput.focus();
    return;
  }

  tasks.unshift({
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    title,
    dueDate: taskDate.value,
    completed: false,
    completedAt: null
  });

  saveTasks();
  taskForm.reset();
  taskInput.focus();
  renderTasks();
  renderStudyStatistics();
});

filterButtons.forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    filterButtons.forEach(item => item.classList.toggle("active", item === button));
    renderTasks();
  });
});

document.querySelector("#todayDate").textContent =
  new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date());

renderTasks();


// StudyFlow 2.0 — учебный календарь
const EVENT_STORAGE_KEY = "studyflow.calendar-events.v1";
const calendarGrid = document.querySelector("#calendarGrid");
const calendarMonthLabel = document.querySelector("#calendarMonth");
const selectedDateTitle = document.querySelector("#selectedDateTitle");
const calendarAgenda = document.querySelector("#calendarAgenda");
const eventForm = document.querySelector("#eventForm");
const eventTitleInput = document.querySelector("#eventTitle");
let calendarCursor = new Date();
let selectedCalendarDate = toDateKey(new Date());
let calendarEvents = loadCalendarEvents();

function toDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(key) {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function loadCalendarEvents() {
  try {
    const saved = JSON.parse(localStorage.getItem(EVENT_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveCalendarEvents() {
  localStorage.setItem(EVENT_STORAGE_KEY, JSON.stringify(calendarEvents));
}

function dateLabel(key, options = { day: "numeric", month: "long", year: "numeric" }) {
  return new Intl.DateTimeFormat("ru-RU", options).format(parseDateKey(key));
}

function itemsForDate(key) {
  const dueTasks = tasks.filter(task => task.dueDate === key).map(task => ({
    id: task.id, title: task.title, kind: "Задание", completed: task.completed
  }));
  const events = calendarEvents.filter(event => event.date === key).map(event => ({
    id: event.id, title: event.title, kind: "Событие", completed: false
  }));
  return [...events, ...dueTasks];
}

function renderCalendar() {
  if (!calendarGrid) return;
  const year = calendarCursor.getFullYear();
  const month = calendarCursor.getMonth();
  calendarMonthLabel.textContent = new Intl.DateTimeFormat("ru-RU", {
    month: "long", year: "numeric"
  }).format(calendarCursor);

  const firstDay = new Date(year, month, 1);
  const mondayOffset = (firstDay.getDay() + 6) % 7;
  const gridStart = new Date(year, month, 1 - mondayOffset);
  const todayKey = toDateKey(new Date());
  calendarGrid.replaceChildren();

  for (let index = 0; index < 42; index += 1) {
    const date = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + index);
    const key = toDateKey(date);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.textContent = date.getDate();
    button.setAttribute("aria-label", dateLabel(key));
    if (date.getMonth() !== month) button.classList.add("outside");
    if (key === todayKey) button.classList.add("today");
    if (key === selectedCalendarDate) button.classList.add("selected");
    if (itemsForDate(key).length) button.classList.add("has-items");
    button.addEventListener("click", () => {
      selectedCalendarDate = key;
      renderCalendar();
    });
    calendarGrid.append(button);
  }

  selectedDateTitle.textContent = dateLabel(selectedCalendarDate);
  renderCalendarAgenda();
}

function renderCalendarAgenda() {
  calendarAgenda.replaceChildren();
  const items = itemsForDate(selectedCalendarDate);
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "agenda-empty";
    empty.textContent = "На эту дату пока ничего не запланировано.";
    calendarAgenda.append(empty);
    return;
  }

  items.forEach(item => {
    const card = document.createElement("article");
    card.className = "agenda-item";
    const title = document.createElement("strong");
    title.textContent = item.title;
    const meta = document.createElement("small");
    meta.textContent = item.kind + (item.completed ? " · выполнено" : "");
    if (item.kind === "Событие") {
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "event-delete";
      remove.textContent = "×";
      remove.setAttribute("aria-label", "Удалить событие");
      remove.addEventListener("click", () => {
        calendarEvents = calendarEvents.filter(event => event.id !== item.id);
        saveCalendarEvents();
        renderCalendar();
        renderStudyStatistics();
      });
      card.append(remove);
    }
    card.append(title, meta);
    calendarAgenda.append(card);
  });
}

document.querySelector("#prevMonth").addEventListener("click", () => {
  calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() - 1, 1);
  renderCalendar();
});

document.querySelector("#nextMonth").addEventListener("click", () => {
  calendarCursor = new Date(calendarCursor.getFullYear(), calendarCursor.getMonth() + 1, 1);
  renderCalendar();
});

eventForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = eventTitleInput.value.trim();
  if (!title) return;
  calendarEvents.push({
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    title,
    date: selectedCalendarDate
  });
  saveCalendarEvents();
  eventForm.reset();
  renderCalendar();
  renderStudyStatistics();
});

renderCalendar();


// StudyFlow 2.0 — Pomodoro focus timer
const POMODORO_STORAGE_KEY = "studyflow.pomodoro.v1";
const pomodoroClock = document.querySelector("#pomodoroClock");
const pomodoroStatus = document.querySelector("#pomodoroStatus");
const pomodoroStart = document.querySelector("#pomodoroStart");
const pomodoroReset = document.querySelector("#pomodoroReset");
const pomodoroSessionsLabel = document.querySelector("#pomodoroSessions");
const pomodoroTabs = document.querySelectorAll(".pomodoro-tab");
const pomodoroDefaults = { focus: 25, short: 5, long: 15 };
const pomodoroMessages = {
  focus: "Время сосредоточиться на одной задаче.",
  short: "Небольшая пауза поможет восстановить силы.",
  long: "Отдохни подольше — ты хорошо поработал."
};
let pomodoroSettings = loadPomodoroSettings();
let pomodoroMode = "focus";
let pomodoroRemaining = pomodoroSettings.focus * 60;
let pomodoroInterval = null;
let pomodoroEndsAt = null;
let pomodoroSessions = loadPomodoroSessions();
let pomodoroFocusHistory = loadPomodoroFocusHistory();

function loadPomodoroSettings() {
  try {
    const saved = JSON.parse(localStorage.getItem(POMODORO_STORAGE_KEY) || "{}");
    return Object.fromEntries(Object.entries(pomodoroDefaults).map(([key, fallback]) => {
      const value = Number(saved.settings?.[key]);
      return [key, Number.isInteger(value) && value >= 1 && value <= (key === "focus" ? 90 : key === "short" ? 30 : 60) ? value : fallback];
    }));
  } catch {
    return { ...pomodoroDefaults };
  }
}

function loadPomodoroSessions() {
  try {
    const value = Number(JSON.parse(localStorage.getItem(POMODORO_STORAGE_KEY) || "{}").sessions);
    return Number.isInteger(value) && value >= 0 ? value : 0;
  } catch {
    return 0;
  }
}

function loadPomodoroFocusHistory() {
  try {
    const history = JSON.parse(localStorage.getItem(POMODORO_STORAGE_KEY) || "{}").focusHistory;
    return Array.isArray(history) ? history.filter(item => typeof item === "string" && !Number.isNaN(Date.parse(item))) : [];
  } catch {
    return [];
  }
}

function savePomodoroData() {
  localStorage.setItem(POMODORO_STORAGE_KEY, JSON.stringify({
    settings: pomodoroSettings,
    sessions: pomodoroSessions,
    focusHistory: pomodoroFocusHistory
  }));
}

function formatPomodoroTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return String(minutes).padStart(2, "0") + ":" + String(remainder).padStart(2, "0");
}

function renderPomodoro() {
  pomodoroClock.textContent = formatPomodoroTime(pomodoroRemaining);
  pomodoroSessionsLabel.textContent = pomodoroSessions + (pomodoroSessions === 1 ? " сессия завершена" : " сессий завершено");
  pomodoroTabs.forEach(tab => {
    const active = tab.dataset.mode === pomodoroMode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-pressed", String(active));
  });
  document.title = (pomodoroInterval ? formatPomodoroTime(pomodoroRemaining) + " · " : "") + "StudyFlow — учебный планировщик";
}

function stopPomodoroInterval() {
  if (pomodoroInterval !== null) {
    clearInterval(pomodoroInterval);
    pomodoroInterval = null;
  }
  pomodoroEndsAt = null;
}

function playPomodoroSignal() {
  if (localStorage.getItem("studyflow.sound.v1") === "false") return;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    [660, 880, 660].forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.frequency.value = frequency;
      oscillator.type = "sine";
      gain.gain.setValueAtTime(0.0001, context.currentTime + index * 0.24);
      gain.gain.exponentialRampToValueAtTime(0.12, context.currentTime + index * 0.24 + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, context.currentTime + index * 0.24 + 0.2);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(context.currentTime + index * 0.24);
      oscillator.stop(context.currentTime + index * 0.24 + 0.22);
    });
    window.setTimeout(() => context.close(), 1200);
  } catch (error) {
    // Audio is optional; the timer still works if browser audio is unavailable.
  }
}

function completePomodoro() {
  stopPomodoroInterval();
  pomodoroRemaining = 0;
  if (pomodoroMode === "focus") {
    pomodoroSessions += 1;
    pomodoroFocusHistory.push(new Date().toISOString());
    savePomodoroData();
    renderStudyStatistics();
    pomodoroStatus.textContent = "Сессия завершена! Сделай перерыв.";
  } else {
    pomodoroStatus.textContent = "Перерыв завершён. Можно возвращаться к учёбе.";
  }
  pomodoroStart.textContent = "Начать снова";
  playPomodoroSignal();
  renderPomodoro();
}

function tickPomodoro() {
  if (!pomodoroEndsAt) return;
  pomodoroRemaining = Math.max(0, Math.ceil((pomodoroEndsAt - Date.now()) / 1000));
  if (pomodoroRemaining === 0) {
    completePomodoro();
    return;
  }
  renderPomodoro();
}

function startPomodoro() {
  if (pomodoroInterval !== null) {
    stopPomodoroInterval();
    pomodoroStart.textContent = "Продолжить";
    pomodoroStatus.textContent = "Таймер на паузе.";
    renderPomodoro();
    return;
  }
  if (pomodoroRemaining <= 0) pomodoroRemaining = pomodoroSettings[pomodoroMode] * 60;
  pomodoroEndsAt = Date.now() + pomodoroRemaining * 1000;
  pomodoroStart.textContent = "Пауза";
  pomodoroStatus.textContent = pomodoroMessages[pomodoroMode];
  pomodoroInterval = window.setInterval(tickPomodoro, 250);
  tickPomodoro();
}

function resetPomodoro() {
  stopPomodoroInterval();
  pomodoroRemaining = pomodoroSettings[pomodoroMode] * 60;
  pomodoroStart.textContent = "Начать";
  pomodoroStatus.textContent = pomodoroMessages[pomodoroMode];
  renderPomodoro();
}

pomodoroStart.addEventListener("click", startPomodoro);
pomodoroReset.addEventListener("click", resetPomodoro);

pomodoroTabs.forEach(tab => {
  tab.addEventListener("click", () => {
    stopPomodoroInterval();
    pomodoroMode = tab.dataset.mode;
    pomodoroRemaining = pomodoroSettings[pomodoroMode] * 60;
    pomodoroStart.textContent = "Начать";
    pomodoroStatus.textContent = pomodoroMessages[pomodoroMode];
    renderPomodoro();
  });
});

document.querySelector("#savePomodoroSettings").addEventListener("click", () => {
  const inputs = {
    focus: document.querySelector("#focusMinutes"),
    short: document.querySelector("#shortMinutes"),
    long: document.querySelector("#longMinutes")
  };
  const limits = { focus: 90, short: 30, long: 60 };
  const nextSettings = {};
  for (const [key, input] of Object.entries(inputs)) {
    const value = Number(input.value);
    if (!Number.isInteger(value) || value < 1 || value > limits[key]) {
      input.focus();
      pomodoroStatus.textContent = "Проверь длительность: введи число в допустимом диапазоне.";
      return;
    }
    nextSettings[key] = value;
  }
  pomodoroSettings = nextSettings;
  savePomodoroData();
  resetPomodoro();
  pomodoroStatus.textContent = "Настройки сохранены.";
});

document.querySelector("#focusMinutes").value = pomodoroSettings.focus;
document.querySelector("#shortMinutes").value = pomodoroSettings.short;
document.querySelector("#longMinutes").value = pomodoroSettings.long;
renderPomodoro();


// StudyFlow 2.0 — progress dashboard
function renderStudyStatistics() {
  const completed = tasks.filter(task => task.completed).length;
  const focusTotal = pomodoroSessions;
  const eventTotal = calendarEvents.length;
  document.querySelector("#insightCompleted").textContent = completed;
  document.querySelector("#insightFocus").textContent = focusTotal;
  document.querySelector("#insightEvents").textContent = eventTotal;

  const chart = document.querySelector("#activityChart");
  if (!chart) return;
  chart.replaceChildren();
  const days = [];
  const today = new Date();
  for (let offset = 6; offset >= 0; offset -= 1) {
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate() - offset);
    const key = toDateKey(date);
    const taskCount = tasks.filter(task => task.completedAt && toDateKey(new Date(task.completedAt)) === key).length;
    const focusCount = pomodoroFocusHistory.filter(timestamp => toDateKey(new Date(timestamp)) === key).length;
    days.push({ date, key, count: taskCount + focusCount, taskCount, focusCount });
  }
  const maxCount = Math.max(1, ...days.map(day => day.count));
  days.forEach(day => {
    const column = document.createElement("div");
    column.className = "activity-day";
    const wrap = document.createElement("div");
    wrap.className = "activity-bar-wrap";
    const bar = document.createElement("div");
    bar.className = "activity-bar";
    bar.style.height = day.count ? Math.max(7, day.count / maxCount * 100) + "%" : "3px";
    bar.title = day.count + " действий: " + day.taskCount + " заданий, " + day.focusCount + " фокус-сессий";
    wrap.append(bar);
    const label = document.createElement("span");
    label.textContent = new Intl.DateTimeFormat("ru-RU", { weekday: "short" }).format(day.date).replace(".", "");
    column.append(wrap, label);
    chart.append(column);
  });
  const weekTotal = days.reduce((sum, day) => sum + day.count, 0);
  document.querySelector("#activityNote").textContent = weekTotal
    ? "За последние 7 дней: " + weekTotal + " действий — " + days.reduce((sum, day) => sum + day.taskCount, 0) + " заданий и " + days.reduce((sum, day) => sum + day.focusCount, 0) + " фокус-сессий."
    : "Пока нет записей за эту неделю. Выполни задание или заверши фокус-сессию — и здесь появится активность.";
}

renderStudyStatistics();

const settingsDialog=document.querySelector("#settingsDialog");
const settingsMessage=document.querySelector("#settingsMessage");
const profileKey="studyflow.profile.v1", themeKey="studyflow.theme.v1", soundKey="studyflow.sound.v1";
function applyName(name){const value=name.trim()||"Студент";document.querySelector(".sidebar-bottom strong").textContent=value;document.querySelector(".profile-avatar").textContent=Array.from(value)[0].toUpperCase();}
function applyTheme(theme){document.documentElement.dataset.theme=theme==="light"?"light":"dark";}
function showSettings(){document.querySelector("#profileName").value=localStorage.getItem(profileKey)||"Студент";document.querySelector("#themeSelect").value=localStorage.getItem(themeKey)||"dark";document.querySelector("#soundEnabled").checked=localStorage.getItem(soundKey)!=="false";settingsMessage.textContent="";settingsDialog.showModal();}
document.querySelector("#openSettings").addEventListener("click",showSettings);
document.querySelector("#closeSettings").addEventListener("click",()=>settingsDialog.close());
settingsDialog.addEventListener("click",event=>{if(event.target===settingsDialog)settingsDialog.close();});
document.querySelector("#saveSettings").addEventListener("click",()=>{
 const name=document.querySelector("#profileName").value.trim().slice(0,32)||"Студент",theme=document.querySelector("#themeSelect").value,sound=document.querySelector("#soundEnabled").checked;
 localStorage.setItem(profileKey,name);localStorage.setItem(themeKey,theme);localStorage.setItem(soundKey,String(sound));applyName(name);applyTheme(theme);settingsMessage.textContent="Настройки сохранены.";
});
applyName(localStorage.getItem(profileKey)||"Студент");applyTheme(localStorage.getItem(themeKey)||"dark");
function backupData(){return {app:"StudyFlow",version:1,exportedAt:new Date().toISOString(),tasks,calendarEvents,pomodoro:JSON.parse(localStorage.getItem(POMODORO_STORAGE_KEY)||"{}"),profile:localStorage.getItem(profileKey)||"Студент",theme:localStorage.getItem(themeKey)||"dark",sound:localStorage.getItem(soundKey)!=="false"};}
document.querySelector("#exportData").addEventListener("click",()=>{
 const blob=new Blob([JSON.stringify(backupData(),null,2)],{type:"application/json"}),url=URL.createObjectURL(blob),link=document.createElement("a");
 link.href=url;link.download="studyflow-backup-"+toDateKey(new Date())+".json";link.click();URL.revokeObjectURL(url);settingsMessage.textContent="Резервная копия подготовлена.";
});
document.querySelector("#importData").addEventListener("click",()=>document.querySelector("#importFile").click());
document.querySelector("#importFile").addEventListener("change",async event=>{
 const file=event.target.files&&event.target.files[0];if(!file)return;
 try{
  const data=JSON.parse(await file.text());
  if(data.app!=="StudyFlow"||!Array.isArray(data.tasks)||!Array.isArray(data.calendarEvents))throw new Error("Это не резервная копия StudyFlow.");
  if(!data.tasks.every(t=>t&&typeof t.title==="string")||!data.calendarEvents.every(e=>e&&typeof e.title==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)))throw new Error("Файл содержит некорректные данные.");
  tasks=data.tasks;calendarEvents=data.calendarEvents;saveTasks();saveCalendarEvents();
  if(data.pomodoro&&typeof data.pomodoro==="object")localStorage.setItem(POMODORO_STORAGE_KEY,JSON.stringify(data.pomodoro));
  if(typeof data.profile==="string")localStorage.setItem(profileKey,data.profile.slice(0,32));
  if(data.theme==="dark"||data.theme==="light")localStorage.setItem(themeKey,data.theme);
  if(typeof data.sound==="boolean")localStorage.setItem(soundKey,String(data.sound));
  pomodoroSettings=loadPomodoroSettings();pomodoroSessions=loadPomodoroSessions();pomodoroFocusHistory=loadPomodoroFocusHistory();
  renderTasks();renderCalendar();renderStudyStatistics();renderPomodoro();applyName(localStorage.getItem(profileKey)||"Студент");applyTheme(localStorage.getItem(themeKey)||"dark");
  settingsMessage.textContent="Данные успешно импортированы.";
 }catch(error){settingsMessage.textContent=error.message||"Не удалось прочитать файл.";}finally{event.target.value="";}
});
document.querySelector("#resetData").addEventListener("click",()=>{
 if(!confirm("Удалить все задания, события, историю и настройки StudyFlow на этом устройстве?"))return;
 [STORAGE_KEY,EVENT_STORAGE_KEY,POMODORO_STORAGE_KEY,profileKey,themeKey,soundKey].forEach(key=>localStorage.removeItem(key));
 tasks=[];calendarEvents=[];pomodoroSettings={...pomodoroDefaults};pomodoroSessions=0;pomodoroFocusHistory=[];
 renderTasks();renderCalendar();renderStudyStatistics();resetPomodoro();applyName("Студент");applyTheme("dark");settingsMessage.textContent="Данные очищены.";
});
