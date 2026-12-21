export type HoldConfirmState = "idle" | "armed" | "holding";

export interface HoldConfirmOptions {
  /** 长按完成所需时长，默认 1500ms */
  duration?: number;
  /** 进入待确认状态后的自动复位时间，默认 5000ms；设为 0 不自动复位 */
  armTimeout?: number;
  /** 长按完成到触发 onConfirm 的延迟，默认 120ms */
  completeDelay?: number;
  /** 是否与其他已注册的长按确认实例互斥，默认 false */
  exclusive?: boolean;
  /** 状态变化回调 */
  onStateChange?: (state: HoldConfirmState) => void;
  /** 长按完成回调 */
  onConfirm?: () => void;
}

export interface HoldConfirmHandle {
  getState: () => HoldConfirmState;
  reset: () => void;
  destroy: () => void;
}

const exclusiveResets = new Set<() => void>();

function now(): number {
  return typeof performance !== "undefined" && performance.now
    ? performance.now()
    : Date.now();
}

function requestFrame(callback: (time: number) => void): number {
  if (typeof requestAnimationFrame === "function") {
    return requestAnimationFrame(callback);
  }
  return setTimeout(function () {
    callback(now());
  }, 16) as unknown as number;
}

function cancelFrame(id: number): void {
  if (!id) return;
  if (typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(id);
  } else {
    clearTimeout(id);
  }
}

function isDisabled(el: HTMLElement): boolean {
  const button = el as HTMLButtonElement;
  return (
    button.disabled === true ||
    (typeof el.getAttribute === "function" &&
      el.getAttribute("aria-disabled") === "true")
  );
}

// 绑定长按确认交互：短按进入待确认，持续按住填充进度并在完成后触发回调
export function bindHoldConfirm(
  el: HTMLElement,
  options: HoldConfirmOptions = {}
): HoldConfirmHandle {
  const duration =
    options.duration === undefined ? 1500 : Math.max(0, options.duration);
  const armTimeout =
    options.armTimeout === undefined ? 5000 : Math.max(0, options.armTimeout);
  const completeDelay =
    options.completeDelay === undefined
      ? 120
      : Math.max(0, options.completeDelay);

  let state: HoldConfirmState = "idle";
  let rafId = 0;
  let armTimer: number | undefined;
  let completeTimer: number | undefined;
  let suppressTimer: number | undefined;
  let suppressClick = false;

  function setProgress(value: number): void {
    el.style.setProperty("--wb-hold-progress", value + "%");
  }

  function setState(next: HoldConfirmState): void {
    if (state === next) return;
    state = next;
    el.dataset.wbHoldState = state;
    if (options.onStateChange) options.onStateChange(state);
  }

  function clearArmTimer(): void {
    if (armTimer === undefined) return;
    clearTimeout(armTimer);
    armTimer = undefined;
  }

  function scheduleArmReset(): void {
    clearArmTimer();
    if (armTimeout <= 0) return;
    armTimer = setTimeout(function () {
      armTimer = undefined;
      if (state === "armed") reset();
    }, armTimeout);
  }

  function resetOthers(): void {
    if (!options.exclusive) return;
    exclusiveResets.forEach(function (resetFn) {
      if (resetFn !== reset) resetFn();
    });
  }

  function reset(): void {
    cancelFrame(rafId);
    rafId = 0;
    clearArmTimer();
    if (completeTimer !== undefined) {
      clearTimeout(completeTimer);
      completeTimer = undefined;
    }
    setProgress(0);
    setState("idle");
  }

  function arm(): void {
    if (isDisabled(el)) return;
    if (state !== "idle" || completeTimer !== undefined) return;
    resetOthers();
    setState("armed");
    scheduleArmReset();
  }

  function finishHold(): void {
    suppressClick = true;
    setProgress(100);
    setState("idle");
    clearArmTimer();
    if (completeTimer !== undefined) clearTimeout(completeTimer);
    completeTimer = setTimeout(function () {
      completeTimer = undefined;
      setProgress(0);
      if (options.onConfirm) options.onConfirm();
      if (suppressTimer !== undefined) clearTimeout(suppressTimer);
      suppressTimer = setTimeout(function () {
        suppressTimer = undefined;
        suppressClick = false;
      }, 500);
    }, completeDelay);
  }

  function startHold(e?: Event): void {
    if (isDisabled(el)) return;
    if (state === "holding" || completeTimer !== undefined) return;
    if (e && e.preventDefault) e.preventDefault();
    if (state === "idle") resetOthers();
    clearArmTimer();
    setState("holding");
    setProgress(0);
    const start = now();

    function frame(time: number): void {
      if (state !== "holding") return;
      const elapsed = Math.max(0, time - start);
      const percent =
        duration <= 0 ? 100 : Math.min(100, (elapsed / duration) * 100);
      setProgress(percent);
      if (percent >= 100) {
        rafId = 0;
        finishHold();
        return;
      }
      rafId = requestFrame(frame);
    }

    rafId = requestFrame(frame);
  }

  function cancelHold(): void {
    if (state !== "holding") return;
    cancelFrame(rafId);
    rafId = 0;
    setProgress(0);
    setState("armed");
    scheduleArmReset();
  }

  function onPointerDown(e: Event): void {
    const pe = e as PointerEvent;
    if (pe.pointerType === "mouse" && pe.button !== 0) return;
    startHold(e);
  }

  function onPointerUp(): void {
    cancelHold();
  }

  function onPointerLeave(): void {
    if (state === "holding") cancelHold();
  }

  function onClick(e: Event): void {
    if (suppressClick) {
      suppressClick = false;
      if (e.preventDefault) e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
      return;
    }
    if (state === "idle") arm();
  }

  function onKeyDown(e: Event): void {
    const ke = e as KeyboardEvent;
    if (ke.key !== " " && ke.key !== "Enter") return;
    if (ke.repeat) return;
    if (state === "idle" || state === "armed") {
      if (e.preventDefault) e.preventDefault();
      startHold(e);
    }
  }

  function onKeyUp(e: Event): void {
    const ke = e as KeyboardEvent;
    if (ke.key !== " " && ke.key !== "Enter") return;
    if (state === "holding") {
      if (e.preventDefault) e.preventDefault();
      cancelHold();
    }
  }

  function onBlur(): void {
    if (state === "armed" || state === "holding") reset();
  }

  function onContextMenu(e: Event): void {
    if (state === "holding" || state === "armed") {
      if (e.preventDefault) e.preventDefault();
    }
  }

  const hadHoldClass = el.classList.contains("wb-hold-confirm");
  el.classList.add("wb-hold-confirm");
  el.dataset.wbHoldState = state;
  setProgress(0);

  el.addEventListener("pointerdown", onPointerDown);
  el.addEventListener("pointerup", onPointerUp);
  el.addEventListener("pointercancel", onPointerUp);
  el.addEventListener("pointerleave", onPointerLeave);
  el.addEventListener("click", onClick, true);
  el.addEventListener("keydown", onKeyDown);
  el.addEventListener("keyup", onKeyUp);
  el.addEventListener("blur", onBlur);
  el.addEventListener("contextmenu", onContextMenu);

  if (options.exclusive) exclusiveResets.add(reset);

  return {
    getState: function () {
      return state;
    },
    reset: reset,
    destroy: function () {
      reset();
      if (suppressTimer !== undefined) {
        clearTimeout(suppressTimer);
        suppressTimer = undefined;
      }
      suppressClick = false;
      el.removeEventListener("pointerdown", onPointerDown);
      el.removeEventListener("pointerup", onPointerUp);
      el.removeEventListener("pointercancel", onPointerUp);
      el.removeEventListener("pointerleave", onPointerLeave);
      el.removeEventListener("click", onClick, true);
      el.removeEventListener("keydown", onKeyDown);
      el.removeEventListener("keyup", onKeyUp);
      el.removeEventListener("blur", onBlur);
      el.removeEventListener("contextmenu", onContextMenu);
      exclusiveResets.delete(reset);
      if (!hadHoldClass) el.classList.remove("wb-hold-confirm");
    }
  };
}
