const STORAGE_KEY = "fastingStartTime";
const GOAL_STORAGE_KEY = "fastingGoalHours";
const HISTORY_STORAGE_KEY = "fastingHistory";
const GOALS = [12, 14, 16, 18, 20, 24, 36];

const stages = [
  {
    min: 0,
    max: 4,
    badge: "DIGEST",
    title: "소화 및 에너지 저장 중",
    description:
      "방금 먹은 음식을 소화하면서 혈당이 오르고 있습니다. 몸은 들어온 에너지를 정리하고 저장하는 데 집중하고 있어요.",
  },
  {
    min: 4,
    max: 8,
    badge: "SHIFT",
    title: "인슐린 수치가 내려오는 구간",
    description:
      "소화가 거의 마무리되고, 몸은 외부 음식 대신 저장된 에너지를 꺼내 쓰기 시작합니다. 단식 상태로 천천히 넘어가는 시기예요.",
  },
  {
    min: 8,
    max: 12,
    badge: "BURN",
    title: "지방 연소 준비 단계",
    description:
      "간에 저장된 연료가 줄어들면서 몸이 체지방을 에너지로 활용할 준비를 합니다. 배고픔을 조금 더 크게 느낄 수 있어요.",
  },
  {
    min: 12,
    max: 16,
    badge: "KETONE",
    title: "지방 연소 활성화",
    description:
      "인슐린 수치가 더 낮아지고, 지방을 에너지로 쓰는 흐름이 뚜렷해집니다. 이 구간에서 집중감이 좋아졌다고 느끼는 사람도 있습니다.",
  },
  {
    min: 16,
    max: 24,
    badge: "CLEANUP",
    title: "회복과 정리 모드 진입",
    description:
      "단식의 대표적인 동기 구간입니다. 지방 연소 효율이 높아지고, 몸이 오래된 구성 요소를 정리하는 흐름으로 더 깊게 들어갑니다.",
  },
  {
    min: 24,
    max: 30,
    badge: "REPAIR",
    title: "회복 집중 구간",
    description:
      "장시간 단식에 가까워지는 시점입니다. 몸 상태를 잘 살피면서 진행하면 좋고, 무리하지 않는 리듬이 특히 중요해집니다.",
  },
  {
    min: 30,
    max: 36,
    badge: "DEEP",
    title: "깊은 단식 상태",
    description:
      "상당히 긴 구간에 들어섰습니다. 수분과 컨디션을 챙기면서 몸의 반응을 우선으로 두는 편이 좋습니다.",
  },
  {
    min: 36,
    max: Number.POSITIVE_INFINITY,
    badge: "LONG FAST",
    title: "장시간 단식 구간",
    description:
      "매우 긴 단식 단계입니다. 컨디션을 충분히 확인하고 필요하면 적절한 시점에 단식을 마무리하세요.",
  },
];

const timerElement = document.getElementById("timer");
const startTimeTextElement = document.getElementById("start-time-text");
const statusElement = document.getElementById("status");
const phaseBadgeElement = document.getElementById("phase-badge");
const progressTextElement = document.getElementById("progress-text");
const progressFillElement = document.getElementById("progress-fill");
const stageTitleElement = document.getElementById("stage-title");
const stageDescriptionElement = document.getElementById("stage-description");
const milestoneGridElement = document.getElementById("milestone-grid");
const milestoneTemplate = document.getElementById("milestone-template");
const startButton = document.getElementById("start-btn");
const resetButton = document.getElementById("reset-btn");
const installButton = document.getElementById("install-btn");
const mealForm = document.getElementById("meal-form");
const mealInput = document.getElementById("meal-time");
const mealError = document.getElementById("meal-error");
const goalSelect = document.getElementById("fasting-goal");
const goalStatus = document.getElementById("goal-status");
const goalEndTime = document.getElementById("goal-end-time");
const goalProgress = document.getElementById("goal-progress");
const goalProgressFill = document.getElementById("goal-progress-fill");
const calendarMonth = document.getElementById("calendar-month");
const calendarGrid = document.getElementById("calendar-grid");
const historyDate = document.getElementById("history-date");
const historyList = document.getElementById("history-list");
const pageLinks = document.querySelectorAll(".bottom-nav a");

let startTime = readStartTime();
let goalHours = Number(window.localStorage.getItem(GOAL_STORAGE_KEY));
if (!GOALS.includes(goalHours)) goalHours = 16;
goalSelect.value = String(goalHours);
let timerId = null;
let deferredInstallPrompt = null;
let lastHistoryMinute = -1;
let history = readHistory();
let calendarDate = new Date();
calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth(), 1);
let selectedDate = dateKey(new Date());

startButton.addEventListener("click", startFasting);
resetButton.addEventListener("click", resetFasting);
installButton.addEventListener("click", installApp);
mealForm.addEventListener("submit", saveMealTime);
mealInput.addEventListener("input", () => { mealError.textContent = ""; });
goalSelect.addEventListener("change", () => {
  goalHours = Number(goalSelect.value);
  window.localStorage.setItem(GOAL_STORAGE_KEY, String(goalHours));
  render();
  renderCalendar();
});
document.getElementById("prev-month").addEventListener("click", () => changeMonth(-1));
document.getElementById("next-month").addEventListener("click", () => changeMonth(1));
window.addEventListener("hashchange", showCurrentPage);

renderMilestones();
render();
renderCalendar();
showCurrentPage();
startTimerIfNeeded();
registerServiceWorker();

window.addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  deferredInstallPrompt = event;
  installButton.classList.remove("hidden");
});

window.addEventListener("appinstalled", () => {
  deferredInstallPrompt = null;
  installButton.classList.add("hidden");
});

function readStartTime() {
  const value = window.localStorage.getItem(STORAGE_KEY);
  return value ? Number(value) : null;
}

function showCurrentPage() {
  const requested = window.location.hash.slice(1);
  const page = ["timer", "insight", "history", "install"].includes(requested) ? requested : "timer";
  document.querySelectorAll(".app-page").forEach((element) => {
    element.hidden = element.id !== `page-${page}`;
  });
  pageLinks.forEach((link) => {
    if (link.dataset.page === page) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  window.scrollTo(0, 0);
}

function startFasting() {
  finishFasting();
  setStartTime(Date.now());
}

function saveMealTime(event) {
  event.preventDefault();
  const timestamp = new Date(mealInput.value).getTime();
  if (!Number.isFinite(timestamp) || timestamp > Date.now()) {
    mealError.textContent = "현재 이전의 식사 시간을 입력해주세요.";
    return;
  }
  mealError.textContent = "";
  setStartTime(timestamp);
}

function setStartTime(timestamp) {
  startTime = timestamp;
  window.localStorage.setItem(STORAGE_KEY, String(startTime));
  render();
  selectedDate = dateKey(new Date(startTime));
  calendarDate = new Date(new Date(startTime).getFullYear(), new Date(startTime).getMonth(), 1);
  renderCalendar();
  startTimerIfNeeded();
}

function resetFasting() {
  finishFasting();
  startTime = null;
  window.localStorage.removeItem(STORAGE_KEY);
  mealInput.value = "";
  mealError.textContent = "";
  stopTimer();
  render();
  renderCalendar();
}

function readHistory() {
  try {
    const saved = JSON.parse(window.localStorage.getItem(HISTORY_STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved.filter((item) =>
      Number.isFinite(item.start) && Number.isFinite(item.end) && item.end >= item.start && GOALS.includes(item.goal)
    ) : [];
  } catch {
    return [];
  }
}

function finishFasting() {
  if (startTime == null) return;
  history.push({ start: startTime, end: Date.now(), goal: goalHours });
  window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
}

function dateKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function changeMonth(offset) {
  calendarDate = new Date(calendarDate.getFullYear(), calendarDate.getMonth() + offset, 1);
  selectedDate = dateKey(calendarDate);
  renderCalendar();
}

function renderCalendar() {
  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  calendarMonth.textContent = `${year}년 ${month + 1}월`;
  calendarGrid.replaceChildren();
  const records = startTime == null ? history : [...history, { start: startTime, end: null, goal: goalHours }];
  const firstDay = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  for (let i = 0; i < firstDay; i++) {
    const blank = document.createElement("span");
    calendarGrid.appendChild(blank);
  }
  for (let day = 1; day <= days; day++) {
    const key = dateKey(new Date(year, month, day));
    const count = records.filter((record) => dateKey(new Date(record.start)) === key).length;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "calendar-day";
    button.classList.toggle("selected", key === selectedDate);
    button.classList.toggle("has-record", count > 0);
    button.setAttribute("aria-label", `${month + 1}월 ${day}일, 단식 기록 ${count}개`);
    button.setAttribute("aria-pressed", String(key === selectedDate));
    button.textContent = String(day);
    button.addEventListener("click", () => { selectedDate = key; renderCalendar(); });
    calendarGrid.appendChild(button);
  }
  renderHistory(records);
}

function renderHistory(records) {
  const [year, month, day] = selectedDate.split("-").map(Number);
  historyDate.textContent = `${year}년 ${month}월 ${day}일`;
  historyList.replaceChildren();
  const entries = records.filter((record) => dateKey(new Date(record.start)) === selectedDate).sort((a, b) => b.start - a.start);
  if (!entries.length) {
    const empty = document.createElement("p");
    empty.className = "history-empty";
    empty.textContent = "이날 시작한 단식 기록이 없어요.";
    historyList.appendChild(empty);
    return;
  }
  entries.forEach((record) => {
    const item = document.createElement("div");
    item.className = "history-entry";
    const duration = Math.max(0, (record.end ?? Date.now()) - record.start);
    const totalMinutes = Math.floor(duration / 60000);
    const title = document.createElement("strong");
    title.textContent = `${Math.floor(totalMinutes / 60)}시간 ${totalMinutes % 60}분 · ${record.end == null ? "진행 중" : duration >= record.goal * 3600000 ? "목표 달성" : "종료"}`;
    const detail = document.createElement("span");
    detail.textContent = `${formatStartTime(record.start)} 시작 · 목표 ${record.goal}시간`;
    item.append(title, detail);
    historyList.appendChild(item);
  });
}

async function installApp() {
  if (!deferredInstallPrompt) {
    return;
  }

  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installButton.classList.add("hidden");
}

function startTimerIfNeeded() {
  stopTimer();
  if (startTime == null) {
    return;
  }

  timerId = window.setInterval(render, 1000);
}

function stopTimer() {
  if (timerId !== null) {
    window.clearInterval(timerId);
    timerId = null;
  }
}

function render() {
  renderGoal();
  const currentMinute = Math.floor(Date.now() / 60000);
  if (startTime != null && currentMinute !== lastHistoryMinute) {
    lastHistoryMinute = currentMinute;
    renderHistory([...history, { start: startTime, end: null, goal: goalHours }]);
  }
  if (startTime == null) {
    timerElement.textContent = "00:00:00";
    startTimeTextElement.textContent = "아직 기록 없음";
    statusElement.textContent = "단식 시작 전";
    phaseBadgeElement.textContent = "READY";
    phaseBadgeElement.classList.add("idle");
    progressTextElement.textContent = "대기 중";
    progressFillElement.style.width = "0%";
    stageTitleElement.textContent = "단식 가이드를 준비했어요";
    stageDescriptionElement.textContent =
      "식사를 마친 뒤 시작 버튼을 누르면 시간에 따라 달라지는 단식 단계 안내가 여기에 표시됩니다.";
    updateMilestoneStates(-1);
    return;
  }

  const elapsedMs = Math.max(0, Date.now() - startTime);
  const elapsedHours = elapsedMs / (1000 * 60 * 60);
  const elapsedWholeHours = Math.floor(elapsedHours);
  const elapsedMinutes = Math.floor((elapsedMs % (1000 * 60 * 60)) / (1000 * 60));
  const elapsedSeconds = Math.floor((elapsedMs % (1000 * 60)) / 1000);
  const stage = getStage(elapsedHours);

  timerElement.textContent = [
    String(elapsedWholeHours).padStart(2, "0"),
    String(elapsedMinutes).padStart(2, "0"),
    String(elapsedSeconds).padStart(2, "0"),
  ].join(":");
  startTimeTextElement.textContent = formatStartTime(startTime);

  statusElement.textContent = stage.title;
  phaseBadgeElement.textContent = stage.badge;
  phaseBadgeElement.classList.remove("idle");
  stageTitleElement.textContent = stage.title;
  stageDescriptionElement.textContent = stage.description;

  const progress = getStageProgress(stage, elapsedHours);
  progressTextElement.textContent =
    stage.max === Number.POSITIVE_INFINITY
      ? `${elapsedWholeHours}시간째 진행 중`
      : `${Math.round(progress)}%`;
  progressFillElement.style.width = `${progress}%`;

  updateMilestoneStates(elapsedHours);
}

function renderGoal() {
  if (startTime == null) {
    goalStatus.textContent = "식사 시간을 기록하면 목표까지 남은 시간이 표시됩니다.";
    goalEndTime.textContent = "";
    goalProgressFill.style.width = "0%";
    goalProgress.setAttribute("aria-valuenow", "0");
    return;
  }
  const duration = goalHours * 60 * 60 * 1000;
  const elapsed = Math.max(0, Date.now() - startTime);
  const remaining = Math.max(0, duration - elapsed);
  const progress = Math.min(100, Math.floor((elapsed / duration) * 100));
  if (remaining === 0) {
    goalStatus.textContent = `${goalHours}시간 목표를 달성했어요!`;
  } else {
    const seconds = Math.ceil(remaining / 1000);
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    goalStatus.textContent = `목표까지 ${hours}시간 ${minutes}분 ${seconds % 60}초 남았어요`;
  }
  goalEndTime.textContent = `목표 시각 · ${formatStartTime(startTime + duration)}`;
  goalProgressFill.style.width = `${progress}%`;
  goalProgress.setAttribute("aria-valuenow", String(progress));
}

function getStage(hours) {
  return stages.find((stage) => hours >= stage.min && hours < stage.max) ?? stages.at(-1);
}

function getStageProgress(stage, hours) {
  if (stage.max === Number.POSITIVE_INFINITY) {
    return 100;
  }

  const ratio = ((hours - stage.min) / (stage.max - stage.min)) * 100;
  return Math.max(0, Math.min(100, ratio));
}

function renderMilestones() {
  milestoneGridElement.innerHTML = "";

  stages.forEach((stage) => {
    const node = milestoneTemplate.content.firstElementChild.cloneNode(true);
    node.dataset.min = String(stage.min);
    node.dataset.max = String(stage.max);
    node.querySelector(".milestone-range").textContent =
      stage.max === Number.POSITIVE_INFINITY
        ? `${stage.min}h+`
        : `${stage.min}h - ${stage.max}h`;
    node.querySelector(".milestone-title").textContent = stage.title;
    node.querySelector(".milestone-copy").textContent = stage.description;
    milestoneGridElement.appendChild(node);
  });
}

function updateMilestoneStates(hours) {
  milestoneGridElement.querySelectorAll(".milestone-card").forEach((card) => {
    const min = Number(card.dataset.min);
    const max = Number(card.dataset.max);
    const stateElement = card.querySelector(".milestone-state");
    const isActive = hours >= min && hours < max;
    const isComplete = hours >= max && Number.isFinite(max);

    card.classList.toggle("active", isActive);
    card.classList.toggle("complete", isComplete);
    stateElement.classList.toggle("is-active", isActive);
    stateElement.classList.toggle("is-complete", isComplete);

    if (hours < 0) {
      stateElement.textContent = "예정";
    } else if (isActive) {
      stateElement.textContent = "현재";
    } else if (isComplete) {
      stateElement.textContent = "완료";
    } else {
      stateElement.textContent = "예정";
    }
  });
}

function formatStartTime(timestamp) {
  return new Intl.DateTimeFormat("ko-KR", {
    month: "long",
    day: "numeric",
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(timestamp));
}

function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) {
    return;
  }

  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {
      // Keep the app usable even if service worker registration fails.
    });
  });
}
