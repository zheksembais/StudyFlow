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
      saveTasks();
      renderTasks();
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
    completed: false
  });

  saveTasks();
  taskForm.reset();
  taskInput.focus();
  renderTasks();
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
});

renderCalendar();
