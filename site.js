// gallerymop.com: reveal sections as they scroll in, keep the header out of the way while reading, pause
// animations that are off screen, play the sweep while it's on screen and roll its figure up once.
// No libraries, no network, nothing stored. With Reduce Motion everything is shown as it ends.
(() => {
  const root = document.documentElement;
  root.classList.add("ready"); // tells the head script that reveals will happen
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canObserve = "IntersectionObserver" in window;

  // Header: frosted once the page has scrolled; slides away reading down, back on the way up.
  // One passive listener, one rAF per frame at most, and no layout reads beyond scrollY.
  const head = document.querySelector(".top");
  if (head) {
    let lastY = window.scrollY;
    let queued = false;
    const update = () => {
      queued = false;
      const y = Math.max(0, window.scrollY);
      head.classList.toggle("stuck", y > 4);
      if (y < 160) head.classList.remove("away");
      else if (y > lastY + 6) head.classList.add("away");
      else if (y < lastY - 6) head.classList.remove("away");
      if (Math.abs(y - lastY) > 6 || y < 160) lastY = y;
    };
    window.addEventListener("scroll", () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
    // The browser restores a reload's or back navigation's scroll position after this runs, without always
    // firing a scroll event: check again once it has, so the header is never clear over text.
    window.addEventListener("load", update);
    window.addEventListener("pageshow", update);
  }

  const reveal = document.querySelectorAll(".rv");
  if (motion.matches || !canObserve) {
    reveal.forEach((el) => el.classList.add("in"));
    return;
  }

  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add("in");
        seen.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px" },
  );
  reveal.forEach((el) => seen.observe(el));

  // Infinite loops (aurora, phone, strip, scan line, button sheen) only run while they can be seen.
  const idle = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle("idle", !e.isIntersecting);
  });
  document.querySelectorAll(".hero, .visual, .close, .store, .guide-cta").forEach((el) => idle.observe(el));

  // The sweep: plays while on screen. The figure starts from 0 and rolls up in step with the tiles leaving.
  const tiles = document.getElementById("tiles");
  const count = document.getElementById("count");
  if (!tiles || !count) return;
  const to = Number(count.dataset.to);
  const show = (v) => {
    count.textContent = Number.isInteger(to) ? String(Math.round(v)) : v.toFixed(1);
  };
  let rolled = false;
  show(0);
  const roll = () => {
    rolled = true;
    let t0 = 0;
    const step = (now) => {
      if (!t0) t0 = now + 900; // the first tiles start to leave ~0.9 s into the loop
      const p = Math.min(1, Math.max(0, (now - t0) / 1300));
      show(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  new IntersectionObserver(
    ([e]) => {
      tiles.classList.toggle("play", e.isIntersecting);
      if (e.isIntersecting && !rolled) roll();
    },
    { threshold: 0.4 },
  ).observe(tiles);
})();
