import { animate, inView, scroll, stagger } from "motion";

const EASE_EDITORIAL: [number, number, number, number] = [0.22, 1, 0.36, 1];
const EASE_IMAGE: [number, number, number, number] = [0.16, 1, 0.3, 1];
const EASE_UI: [number, number, number, number] = [0.25, 1, 0.5, 1];

let routeCleanups: Array<() => void> = [];
let globalInitialized = false;

function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

function qAll(root: ParentNode, selector: string): HTMLElement[] {
  return Array.from(root.querySelectorAll<HTMLElement>(selector));
}

function qOne(root: ParentNode, selector: string): HTMLElement | null {
  return root.querySelector<HTMLElement>(selector);
}

function clearAfterFinish(
  controls: { finished: Promise<unknown> },
  els: HTMLElement[],
  clearTransform = true
): void {
  controls.finished
    .then(() => {
      for (const el of els) {
        el.style.willChange = "";
        if (clearTransform) {
          el.style.transform = "";
        }
      }
    })
    .catch(() => {
      // Cancelled during route navigation
    });
}

function hideElements(els: HTMLElement[], y = 24, scale?: number): void {
  const transform =
    scale !== undefined
      ? `translate3d(0, ${y}px, 0) scale(${scale})`
      : `translate3d(0, ${y}px, 0)`;

  for (const el of els) {
    el.style.opacity = "0";
    el.style.transform = transform;
    el.style.willChange = "transform, opacity";
  }
}

interface RevealOptions {
  y?: number;
  scale?: number;
  duration?: number;
  staggerStep?: number;
  startDelay?: number;
  clearTransform?: boolean;
  scaleImages?: boolean;
  margin?: string;
}

function animateInElements(els: HTMLElement[], opts: RevealOptions = {}): void {
  if (!els.length) return;
  const {
    y = 22,
    scale,
    duration = 0.68,
    staggerStep = 0.07,
    startDelay = 0,
    clearTransform = true,
    scaleImages = false,
  } = opts;

  const keyframes: Record<string, unknown> = {
    opacity: [0, 1],
    y: [y, 0],
  };
  if (scale !== undefined) keyframes.scale = [scale, 1];

  const controls = animate(els, keyframes, {
    duration,
    delay: els.length > 1 ? stagger(staggerStep, { startDelay }) : startDelay,
    ease: EASE_EDITORIAL,
  });

  clearAfterFinish(controls, els, clearTransform);

  if (scaleImages) {
    const imgs: HTMLElement[] = [];
    for (const el of els) {
      if (el.tagName === "IMG") imgs.push(el);
      else imgs.push(...qAll(el, "img"));
    }
    if (imgs.length) {
      const imgControls = animate(
        imgs,
        { scale: [1.05, 1] },
        {
          duration: Math.max(duration + 0.16, 0.84),
          delay: imgs.length > 1 ? stagger(staggerStep, { startDelay }) : startDelay,
          ease: EASE_IMAGE,
        }
      );
      clearAfterFinish(imgControls, imgs, true);
    }
  }
}

function revealOnScroll(
  triggerEl: Element | null,
  targets: HTMLElement[],
  opts: RevealOptions = {}
): void {
  if (!triggerEl || !targets.length) return;
  if (prefersReducedMotion()) return;

  const { y = 24, scale, margin = "0px 0px -48px 0px" } = opts;
  hideElements(targets, y, scale);

  let triggered = false;
  const stop = inView(
    triggerEl,
    () => {
      if (triggered) return;
      triggered = true;
      animateInElements(targets, opts);
    },
    { margin: margin as never, amount: "some" }
  );

  routeCleanups.push(stop);
}

export function resetRouteMotion(): void {
  for (const stop of routeCleanups) {
    try {
      stop();
    } catch {
      // Ignore already-disposed observers
    }
  }
  routeCleanups = [];
}

export function initGlobalMotion(): void {
  if (globalInitialized || prefersReducedMotion()) return;
  globalInitialized = true;

  const bar = document.getElementById("scroll-progress-bar");
  if (bar) {
    scroll(animate(bar, { scaleX: [0, 1] }, { ease: "linear" }));
  }

  const bgArt = document.getElementById("bakery-bg-art");
  if (bgArt) {
    scroll(animate(bgArt, { y: [0, -56] }, { ease: "linear" }));
  }

  const footer = document.getElementById("site-footer");
  if (footer) {
    const cols = qAll(footer, ".footer-grid > *, .footer-base, .footer-demo-bar");
    if (cols.length) {
      hideElements(cols, 18);
      let done = false;
      inView(
        footer,
        () => {
          if (done) return;
          done = true;
          animateInElements(cols, { y: 18, duration: 0.64, staggerStep: 0.06 });
        },
        { margin: "0px 0px -24px 0px" as never, amount: "some" }
      );
    }
  }
}

function choreographRouteHead(page: HTMLElement): void {
  const headItems = qAll(page, ".route-head-inner > *");
  if (!headItems.length) return;
  hideElements(headItems, 18);
  animateInElements(headItems, {
    y: 18,
    duration: 0.62,
    staggerStep: 0.065,
    startDelay: 0.04,
  });
}

function choreographHome(page: HTMLElement): void {
  const hero = qOne(page, "#hero-sec");
  if (hero) {
    const copyEls = qAll(
      hero,
      ".hero-kicker, .hero-title, .hero-sub, .hero-actions, .hero-roast-strip"
    );
    const stageEls = qAll(hero, ".bag-tilt-wrap, .hero-swatches");
    if (copyEls.length) {
      hideElements(copyEls, 22);
      animateInElements(copyEls, {
        y: 22,
        duration: 0.68,
        staggerStep: 0.07,
        startDelay: 0.04,
      });
    }
    if (stageEls.length) {
      hideElements(stageEls, 26, 0.97);
      animateInElements(stageEls, {
        y: 26,
        scale: 0.97,
        duration: 0.78,
        staggerStep: 0.09,
        startDelay: 0.14,
      });
    }
  }

  qAll(page, ".reveal-sec").forEach((sec) => {
    const children = qAll(sec, ".reveal-item");
    if (children.length) {
      revealOnScroll(sec, children, {
        y: 24,
        duration: 0.7,
        staggerStep: 0.08,
      });
    }
  });
}

function choreographInner(page: HTMLElement): void {
  choreographRouteHead(page);
  qAll(page, ".reveal-sec").forEach((sec) => {
    const children = qAll(sec, ".reveal-item");
    if (children.length) {
      revealOnScroll(sec, children, {
        y: 22,
        duration: 0.66,
        staggerStep: 0.07,
      });
    }
  });
}

export function choreographRoute(page: HTMLElement, routeKey: string): void {
  resetRouteMotion();
  if (prefersReducedMotion()) return;

  animate(page, { opacity: [0, 1] }, { duration: 0.3, ease: EASE_UI });

  if (routeKey === "home") choreographHome(page);
  else choreographInner(page);
}

export function animateDishFilterCards(container: HTMLElement): void {
  if (prefersReducedMotion()) return;
  const cards = qAll(container, ".dish-card");
  if (!cards.length) return;
  hideElements(cards, 18, 0.98);
  animateInElements(cards, {
    y: 18,
    scale: 0.98,
    duration: 0.44,
    staggerStep: 0.05,
    scaleImages: true,
  });
}

export function animateDrawerOpen(
  backdrop: HTMLElement,
  drawer: HTMLElement
): void {
  if (prefersReducedMotion()) return;
  animate(backdrop, { opacity: [0, 1] }, { duration: 0.22, ease: EASE_UI });
  const slide = animate(
    drawer,
    { x: ["100%", "0%"] },
    { duration: 0.38, ease: EASE_EDITORIAL }
  );
  clearAfterFinish(slide, [drawer], true);

  const items = qAll(drawer, ".bag-item");
  if (items.length) {
    hideElements(items, 12);
    animateInElements(items, {
      y: 12,
      duration: 0.38,
      staggerStep: 0.045,
      startDelay: 0.12,
    });
  }
}

export function animateDrawerClose(
  backdrop: HTMLElement,
  drawer: HTMLElement,
  onDone: () => void
): void {
  if (prefersReducedMotion()) {
    onDone();
    return;
  }
  animate(backdrop, { opacity: [1, 0] }, { duration: 0.2, ease: EASE_UI });
  const slide = animate(
    drawer,
    { x: ["0%", "100%"] },
    { duration: 0.24, ease: EASE_UI }
  );
  slide.finished
    .then(() => {
      backdrop.style.opacity = "";
      drawer.style.transform = "";
      onDone();
    })
    .catch(() => onDone());
}

export function animateMenuSheetOpen(sheet: HTMLElement): void {
  if (prefersReducedMotion()) return;
  animate(sheet, { opacity: [0, 1] }, { duration: 0.24, ease: EASE_UI });
  const links = qAll(sheet, ".menu-sheet-links a");
  if (links.length) {
    hideElements(links, 18);
    animateInElements(links, {
      y: 18,
      duration: 0.48,
      staggerStep: 0.05,
      startDelay: 0.06,
    });
  }
}

export function animateMenuSheetClose(
  sheet: HTMLElement,
  onDone: () => void
): void {
  if (prefersReducedMotion()) {
    onDone();
    return;
  }
  const fade = animate(
    sheet,
    { opacity: [1, 0] },
    { duration: 0.18, ease: EASE_UI }
  );
  fade.finished
    .then(() => {
      sheet.style.opacity = "";
      onDone();
    })
    .catch(() => onDone());
}

export function animateConfirmCard(card: HTMLElement): void {
  if (prefersReducedMotion()) return;
  hideElements([card], 16, 0.98);
  animateInElements([card], {
    y: 16,
    scale: 0.98,
    duration: 0.48,
    clearTransform: true,
  });
}
