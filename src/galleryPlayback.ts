type Draw = (elapsed: number, cssWidth: number) => void;
interface Card {
  canvas: HTMLCanvasElement;
  button: Element | null;
  draw: Draw;
  animate: boolean;
  visible: boolean;
  dirty: boolean;
  paintedAt: number;
  scheduledAt: number;
  elapsed: number;
  width: number;
  height: number;
}

/** One frame scheduler serves the visible plates. Offscreen plates hold their last pose. */
export class GalleryPlayback {
  private cards = new Map<Element, Card>();
  private windows = new Map<Element, (near: boolean) => void>();
  private proximity?: IntersectionObserver;
  private frame = 0;
  private wakeTimer = 0;
  private moving = false;
  private size?: ResizeObserver;
  private visibility?: IntersectionObserver;

  watchWindow(element: Element, update: (near: boolean) => void) {
    this.proximity ??= new IntersectionObserver(entries => {
      for (const entry of entries) this.windows.get(entry.target)?.(entry.isIntersecting);
    }, { rootMargin: "320px" });
    this.windows.set(element, update);
    this.proximity.observe(element);
    return () => {
      this.proximity?.unobserve(element);
      this.windows.delete(element);
      if (!this.windows.size) {
        this.proximity?.disconnect();
        this.proximity = undefined;
      }
    };
  }

  setPlaying(value: boolean) {
    this.moving = value;
    this.resume();
  }

  attach(canvas: HTMLCanvasElement, animate: boolean, draw: Draw) {
    if (!this.cards.size) {
      this.size = new ResizeObserver((entries) => {
        for (const entry of entries) {
          const card = this.cards.get(entry.target);
          if (!card) continue;
          card.width = entry.contentRect.width;
          card.height = entry.contentRect.height;
          card.dirty = true;
        }
        this.schedule();
      });
      this.visibility = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            const card = this.cards.get(entry.target);
            if (!card) continue;
            card.visible = entry.isIntersecting && entry.intersectionRatio > 0;
            if (!card.visible) card.paintedAt = card.scheduledAt = -Infinity;
          }
          this.schedule();
        },
        { threshold: [0, 0.001] },
      );
      document.addEventListener("visibilitychange", this.resume);
      window.addEventListener("resize", this.resize);
    }
    const card: Card = {
      canvas,
      draw,
      animate,
      button: canvas.closest("button"),
      dirty: true,
      visible: false,
      paintedAt: -Infinity,
      scheduledAt: -Infinity,
      elapsed: 0,
      width: 0,
      height: 0,
    };
    this.cards.set(canvas, card);
    if (animate) {
      card.button?.addEventListener("pointerenter", this.wake);
      card.button?.addEventListener("focus", this.wake);
    }
    try {
      this.size!.observe(canvas, { box: "device-pixel-content-box" });
    } catch {
      this.size!.observe(canvas);
    }
    this.visibility!.observe(canvas);
    return () => {
      this.cards.delete(canvas);
      this.size?.unobserve(canvas);
      this.visibility?.unobserve(canvas);
      card.button?.removeEventListener("pointerenter", this.wake);
      card.button?.removeEventListener("focus", this.wake);
      if (!this.cards.size) {
        cancelAnimationFrame(this.frame);
        clearTimeout(this.wakeTimer);
        this.frame = 0;
        this.wakeTimer = 0;
        this.size?.disconnect();
        this.visibility?.disconnect();
        document.removeEventListener("visibilitychange", this.resume);
        window.removeEventListener("resize", this.resize);
      }
    };
  }

  invalidate(canvas: HTMLCanvasElement) {
    const card = this.cards.get(canvas);
    if (card) {
      card.dirty = true;
      this.schedule();
    }
  }

  private resume = () => {
    for (const card of this.cards.values())
      card.paintedAt = card.scheduledAt = -Infinity;
    this.schedule();
  };
  private resize = () => {
    for (const card of this.cards.values()) card.dirty = true;
    this.schedule();
  };
  private wake = () => this.schedule();
  private schedule(delay = 0) {
    clearTimeout(this.wakeTimer);
    this.wakeTimer = 0;
    if (!this.cards.size || this.frame || document.hidden) return;
    if (delay > 17) {
      this.wakeTimer = window.setTimeout(this.wake, delay - 12);
    } else {
      this.frame = requestAnimationFrame(this.paint);
    }
  }

  private paint = (now: number) => {
    this.frame = 0;
    if (document.hidden) return;
    const due: { card: Card; priority: number; interval: number }[] = [];
    let nextDeadline = Infinity;
    for (const card of this.cards.values()) {
      if (!card.visible || !card.width || !card.height) continue;
      const moving = this.moving && card.animate;
      const interval = moving ? (card.button?.matches(":hover, :focus") ? 1000 / 30 : 100) : 0;
      if (card.dirty) due.push({ card, priority: Infinity, interval });
      else if (moving) {
        const priority = (now - card.scheduledAt) / interval;
        if (priority >= 0.98) due.push({ card, priority, interval });
        else nextDeadline = Math.min(nextDeadline, card.scheduledAt + interval);
      }
    }
    // Serve the most overdue card first. Yield after an expensive frame.
    due.sort((a, b) => b.priority - a.priority);
    const started = performance.now();
    let painted = 0;
    for (const { card, interval } of due) {
      const ratio = window.devicePixelRatio || 1;
      const width = Math.max(1, Math.round(card.width * ratio));
      const height = Math.max(1, Math.round(card.height * ratio));
      if (card.canvas.width !== width) card.canvas.width = width;
      if (card.canvas.height !== height) card.canvas.height = height;
      if (this.moving && card.animate && Number.isFinite(card.paintedAt))
        card.elapsed += (now - card.paintedAt) / 1000;
      card.draw(card.elapsed, card.width);
      card.paintedAt = now;
      card.scheduledAt =
        !card.dirty && interval && now - card.scheduledAt < 2 * interval
          ? card.scheduledAt + interval
          : now;
      card.dirty = false;
      if (interval) nextDeadline = Math.min(nextDeadline, card.scheduledAt + interval);
      painted++;
      if (painted >= 2 || performance.now() - started >= 7) break;
    }
    if (painted < due.length) this.schedule();
    else if (Number.isFinite(nextDeadline)) this.schedule(nextDeadline - performance.now());
  };
}
