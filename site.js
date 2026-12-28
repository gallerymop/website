// gallerymop.com: reveal sections as they scroll in, keep the header out of the way while reading, pause
// animations that are off screen, play the sweep while it's on screen, turn the tour's phone to the chapter in
// the middle, and count the privacy figures up once. No libraries, no network, nothing stored. With Reduce
// Motion everything is shown as it ends; without JavaScript the page is complete as written.
(() => {
  const root = document.documentElement;
  root.classList.add("ready"); // tells the head script that reveals will happen
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const canObserve = "IntersectionObserver" in window;
  const scrollDriven = window.CSS && CSS.supports && CSS.supports("animation-timeline: view()");
  if (!scrollDriven || reduced) root.classList.add("no-sda");

  // Phones: the header's links scroll sideways, and in longer languages the current section (Guides on a guide)
  // sits past the edge. Start the row with it in view; only the row moves, never the page.
  const nav = document.querySelector(".top nav");
  const current = nav?.querySelector("[aria-current]");
  if (nav && current && nav.scrollWidth > nav.clientWidth) {
    const n = nav.getBoundingClientRect(), c = current.getBoundingClientRect();
    if (c.right > n.right - 12 || c.left < n.left + 12) nav.scrollLeft += c.left - n.left - (n.width - c.width) / 2;
  }

  // Android: Google Play is the store this phone can use, so in every pair of store buttons it takes the
  // primary place (first, Lumen) and the App Store becomes the quiet one; the header's and the download bar's
  // one button go to Google Play too (body[data-play]). Without JavaScript both stores are simply there.
  const android = /Android/i.test(navigator.userAgent) || navigator.userAgentData?.platform === "Android";
  const playUrl = document.body.dataset.play;
  if (android && playUrl) {
    root.classList.add("android");
    document.querySelectorAll(".stores").forEach((pair) => {
      const apple = pair.querySelector(".store"), play = pair.querySelector(".store-alt");
      if (!apple || !play) return;
      apple.className = "store-alt";
      play.className = "store";
      pair.prepend(play);
    });
    document.querySelectorAll(".top-get-btn, .getbar-go").forEach((a) => (a.href = playUrl));
  }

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

  // Home page: the nav marks the section being read (aria-current="true", a small dot). The section crossing a
  // line a third of the way down the viewport wins; above the first one, nothing is marked.
  if (head && canObserve) {
    const pairs = [...head.querySelectorAll("nav a[href*='#']")]
      .map((a) => {
        const url = new URL(a.href);
        const section = url.pathname === location.pathname ? document.getElementById(url.hash.slice(1)) : null;
        return section ? [section, a] : null;
      })
      .filter(Boolean);
    if (pairs.length) {
      const linkFor = new Map(pairs);
      const mark = (a) => pairs.forEach(([, l]) => (l === a ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current")));
      const inView = new Set();
      const pick = () => {
        // The last section (in page order) whose top has passed the line.
        const passed = pairs.filter(([s]) => inView.has(s));
        mark(passed.length ? passed[passed.length - 1][1] : null);
      };
      const line = new IntersectionObserver(
        (entries) => {
          for (const e of entries) (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target));
          pick();
        },
        { rootMargin: "-33% 0px -66% 0px" },
      );
      linkFor.forEach((_, s) => line.observe(s));
    }
  }

  // The tour: the chapter crossing the middle of the viewport sets the phone's screen (desktop) and is the
  // one in focus where scroll-driven animations aren't available. Works with Reduce Motion too: the screen
  // still changes, only without travel.
  const tour = document.querySelector(".tour");
  if (tour && canObserve) {
    const chapters = [...tour.querySelectorAll(".chapter")];
    const screens = [...tour.querySelectorAll(".tour-screen")];
    const dots = [...tour.querySelectorAll(".tour-dots i")];
    const glare = tour.querySelector(".tour-phone .glare");
    let current = 0;
    const show = (n) => {
      if (n === current) return;
      screens.forEach((s, i) => {
        s.classList.toggle("on", i === n);
        s.classList.toggle("was", i === current);
      });
      dots.forEach((d, i) => d.classList.toggle("on", i === n));
      current = n;
      // A band of light crosses the glass as the screen changes (Web Animations: no reflow, no class juggling).
      if (glare && !reduced && glare.animate) {
        glare.animate(
          [{ transform: "translate3d(-110%,0,0)" }, { transform: "translate3d(110%,0,0)" }],
          { duration: 1100, easing: "cubic-bezier(.16,1,.3,1)" },
        );
      }
    };
    chapters[0]?.classList.add("on");
    const middle = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) {
            e.target.classList.remove("on");
            continue;
          }
          chapters.forEach((c) => c.classList.toggle("on", c === e.target));
          show(Number(e.target.dataset.ch));
        }
      },
      // A thin line across the middle of the viewport.
      { rootMargin: "-49% 0px -49% 0px" },
    );
    chapters.forEach((c) => middle.observe(c));
    // On a phone the chapters are a row to swipe through: let a keyboard reach it and scroll it too.
    const row = tour.querySelector(".tour-steps");
    const reach = () => (row.scrollWidth > row.clientWidth + 1 ? (row.tabIndex = 0) : row.removeAttribute("tabindex"));
    reach();
    window.addEventListener("resize", reach, { passive: true });
  }

  // Phones and narrow windows (below 1024 pt, where the header has no "Get the app"): the download bar. It rises once the page's own first call to action (the hero's button, a guide's
  // headline) has scrolled away above, and steps aside while any other store button or the footer is in
  // view, so there is only ever one way to the store on screen. Closing it lasts for this visit
  // (sessionStorage; a browser that refuses storage simply forgets). With Reduce Motion it appears in place.
  const bar = document.getElementById("getbar");
  const after = document.querySelector("[data-getbar-after]");
  if (bar && after && canObserve) {
    const KEY = "gm-getbar-closed";
    let closed = false;
    try {
      closed = sessionStorage.getItem(KEY) === "1";
    } catch {}
    const phone = window.matchMedia("(pointer: coarse), (max-width: 1023px)"); // where the header has no button
    if (!closed) {
      bar.hidden = false;
      let passed = false;
      const inView = new Set();
      const update = () => bar.classList.toggle("show", !closed && phone.matches && passed && inView.size === 0);
      new IntersectionObserver(([e]) => {
        passed = !e.isIntersecting && e.boundingClientRect.top < 0;
        update();
      }).observe(after);
      const others = new IntersectionObserver((entries) => {
        for (const e of entries) (e.isIntersecting ? inView.add(e.target) : inView.delete(e.target));
        update();
      });
      document.querySelectorAll(".store, .foot").forEach((el) => !after.contains(el) && others.observe(el));
      phone.addEventListener?.("change", update);
      bar.querySelector(".getbar-x").addEventListener("click", () => {
        closed = true;
        try {
          sessionStorage.setItem(KEY, "1");
        } catch {}
        update();
        // Focus was on the close button, which is going away: hand it to the page rather than to nothing.
        if (bar.contains(document.activeElement)) document.getElementById("main")?.focus({ preventScroll: true });
      });
    }
  }

  const reveal = document.querySelectorAll(".rv");
  const counts = document.querySelectorAll("[data-count]");
  if (reduced || !canObserve) {
    reveal.forEach((el) => el.classList.add("in", "done"));
    return;
  }

  const stagger = 60;
  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        const el = e.target;
        el.classList.add("in");
        seen.unobserve(el);
        // After arriving, hover and press take over with their own timing (no reveal delay).
        const i = Number(getComputedStyle(el).getPropertyValue("--i")) || 0;
        setTimeout(() => el.classList.add("done"), 700 + i * stagger);
      }
    },
    // Starts a little before the section scrolls in, so text being read is never still fading.
    { rootMargin: "0px 0px 15% 0px" },
  );
  reveal.forEach((el) => seen.observe(el));

  // Infinite loops (aurora, phones, strip, scan line, button sheen, tour screens) only run while they can be seen.
  const idle = new IntersectionObserver((entries) => {
    for (const e of entries) e.target.classList.toggle("idle", !e.isIntersecting);
  });
  document.querySelectorAll(".hero, .visual, .close, .store, .guide-cta, .tour-stage, .chapter-shot").forEach((el) => idle.observe(el));

  // Privacy figures count up once, when they come into view. The page carries the final value, so without
  // JavaScript (or with Reduce Motion) the number is simply there.
  if (counts.length) {
    const fmt = new Intl.NumberFormat(root.lang || undefined);
    const countUp = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          countUp.unobserve(e.target);
          const el = e.target;
          const to = Number(el.dataset.count);
          if (!(to > 1)) continue;
          const final = el.textContent; // the figure is a block, so a shorter number never moves anything
          let t0 = 0;
          const step = (now) => {
            if (!t0) t0 = now;
            const p = Math.min(1, (now - t0) / 1200);
            const v = Math.round(to * (1 - Math.pow(1 - p, 3)));
            el.textContent = p < 1 ? fmt.format(v) : final;
            if (p < 1) requestAnimationFrame(step);
          };
          el.textContent = fmt.format(0);
          requestAnimationFrame(step);
        }
      },
      { threshold: 0.6 },
    );
    counts.forEach((el) => countUp.observe(el));
  }

  // The sweep: plays while on screen. The figure is the set's real count from the start ("8 ready to go"); it
  // never shows a 0 that the photos on screen contradict.
  const tiles = document.getElementById("tiles");
  if (!tiles) return;
  new IntersectionObserver(
    ([e]) => tiles.classList.toggle("play", e.isIntersecting),
    { threshold: 0.4 },
  ).observe(tiles);
})();
