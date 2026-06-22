const STORAGE_KEY = "fastingStartTime";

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

let startTime = readStartTime();
let timerId = null;
let deferredInstallPrompt = null;

startButton.addEventListener("click", startFasting);
resetButton.addEventListener("click", resetFasting);
installButton.addEventListener("click", installApp);

renderMilestones();
render();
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

function startFasting() {
  startTime = Date.now();
  window.localStorage.setItem(STORAGE_KEY, String(startTime));
  render();
  startTimerIfNeeded();
}

function resetFasting() {
  startTime = null;
  window.localStorage.removeItem(STORAGE_KEY);
  stopTimer();
  render();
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
