let loadingCount = 0;
let showTimer: number | null = null;

function ensureLoadBar(): HTMLElement {
  let bar = document.getElementById("load-bar");
  if (!bar) {
    bar = document.createElement("div");
    bar.id = "load-bar";
    document.body.appendChild(bar);
  }
  return bar;
}

export function initLoadBar(): HTMLElement {
  return ensureLoadBar();
}

export function beginLoading(): void {
  loadingCount++;
  ensureLoadBar();
  if (showTimer !== null) return;
  showTimer = window.setTimeout(function () {
    showTimer = null;
    ensureLoadBar().classList.add("active");
  }, 200);
}

export function endLoading(): void {
  loadingCount = Math.max(0, loadingCount - 1);
  if (loadingCount > 0) return;
  if (showTimer !== null) {
    clearTimeout(showTimer);
    showTimer = null;
  }
  const bar = document.getElementById("load-bar");
  if (bar) bar.classList.remove("active");
}

export async function withLoading<T>(task: Promise<T>): Promise<T> {
  beginLoading();
  try {
    return await task;
  } finally {
    endLoading();
  }
}
