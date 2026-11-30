// gallerymop.com: reveal sections as they scroll in, play the sweep while it's on screen and roll its figure
// up once. No libraries, no network, nothing stored. With Reduce Motion everything is shown as it ends.
(() => {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const reveal = document.querySelectorAll(".rv");
  if (reduce || !("IntersectionObserver" in window)) {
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
    { rootMargin: "0px 0px -10% 0px" },
  );
  reveal.forEach((el) => seen.observe(el));

  const tiles = document.getElementById("tiles");
  const count = document.getElementById("count");
  if (!tiles || !count) return;
  const to = Number(count.dataset.to);
  let rolled = false;
  const roll = () => {
    rolled = true;
    const t0 = performance.now();
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 1600);
      const v = to * (1 - Math.pow(1 - p, 3));
      count.textContent = Number.isInteger(to) ? String(Math.round(v)) : v.toFixed(1);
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
