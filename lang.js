// gallerymop.com: the language switcher (header and footer, one implementation) and the offer of the reader's
// own language. Never redirects. Closing the offer is remembered in this browser only (localStorage); nothing is
// sent anywhere. Without this script the switcher is a plain <details> and still works.
(() => {
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const switchers = [...document.querySelectorAll(".lang-switch")];

  // ---------------------------------------------------------------------------------------------------------
  // The switcher: focus moves into the list on open, arrows move through it (by row and column), Tab cycles
  // inside, Escape and a click outside close it and focus returns to the globe.

  const linksOf = (sw) => [...sw.querySelectorAll(".ls-panel a")];
  const summaryOf = (sw) => sw.querySelector("summary");

  const close = (sw, { focus = false } = {}) => {
    if (!sw.open || sw.classList.contains("closing")) return;
    const done = () => {
      sw.classList.remove("closing");
      sw.open = false;
      if (focus) summaryOf(sw).focus();
    };
    const panel = sw.querySelector(".ls-panel");
    if (reduced() || !panel.getAnimations) return done();
    sw.classList.add("closing");
    // Wait for the closing motion (CSS), then close; a safety timer in case no animation runs.
    const anims = panel.getAnimations();
    const timer = setTimeout(done, 400);
    if (anims.length) Promise.all(anims.map((a) => a.finished)).then(() => { clearTimeout(timer); done(); }, () => {});
  };

  const columns = (ul) => getComputedStyle(ul).gridTemplateColumns.split(" ").filter(Boolean).length || 1;

  switchers.forEach((sw) => {
    const summary = summaryOf(sw);
    summary.setAttribute("aria-expanded", "false");

    // A click on the open summary (or on the backdrop, which is part of it) closes with motion.
    summary.addEventListener("click", (e) => {
      if (!sw.open) return;
      e.preventDefault();
      close(sw);
    });

    sw.addEventListener("toggle", () => {
      summary.setAttribute("aria-expanded", String(sw.open));
      if (!sw.open) return;
      switchers.forEach((other) => other !== sw && other.open && (other.open = false));
      const links = linksOf(sw);
      const current = links.find((a) => a.getAttribute("aria-current") === "page") || links[0];
      // Into the list, at the current language, without scrolling the page under it.
      requestAnimationFrame(() => {
        current?.focus({ preventScroll: true });
        current?.scrollIntoView({ block: "nearest" });
      });
    });

    sw.addEventListener("keydown", (e) => {
      if (!sw.open) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close(sw, { focus: true });
        return;
      }
      const links = linksOf(sw);
      const i = links.indexOf(document.activeElement);
      if (e.key === "Tab") {
        // Cycle between the globe and the languages while open.
        const ring = [summary, ...links];
        const at = ring.indexOf(document.activeElement);
        const next = (at + (e.shiftKey ? -1 : 1) + ring.length) % ring.length;
        e.preventDefault();
        ring[next].focus();
        return;
      }
      if (i < 0 && !["ArrowDown", "ArrowUp"].includes(e.key)) return;
      const cols = columns(sw.querySelector(".ls-panel ul"));
      const rtl = getComputedStyle(sw).direction === "rtl";
      const step = {
        ArrowDown: cols,
        ArrowUp: -cols,
        ArrowRight: rtl ? -1 : 1,
        ArrowLeft: rtl ? 1 : -1,
      }[e.key];
      let to = null;
      if (e.key === "Home") to = 0;
      else if (e.key === "End") to = links.length - 1;
      else if (step !== undefined) to = i < 0 ? (step > 0 ? 0 : links.length - 1) : Math.min(links.length - 1, Math.max(0, i + step));
      if (to === null) return;
      e.preventDefault();
      links[to].focus();
    });
  });

  // A click anywhere else closes it (the backdrop covers most of the page, this catches the rest).
  document.addEventListener("click", (e) => {
    switchers.forEach((sw) => {
      if (sw.open && !sw.contains(e.target)) close(sw);
    });
  });

  // ---------------------------------------------------------------------------------------------------------
  // The offer: if the browser prefers a language this page also exists in, say so under the globe.

  const KEY = "gm.langNote.dismissed";
  const note = document.getElementById("lang-note");
  if (!note) return;
  const read = () => {
    try {
      return localStorage.getItem(KEY);
    } catch {
      return null;
    }
  };
  if (read()) return;

  const current = document.documentElement.lang.toLowerCase();
  // The same page in other languages, from the hreflang alternates in <head>.
  const pages = new Map();
  document.querySelectorAll('link[rel="alternate"][hreflang]').forEach((l) => {
    const h = l.getAttribute("hreflang");
    if (h !== "x-default") pages.set(h.toLowerCase(), new URL(l.href).pathname);
  });
  const has = (code) => (pages.has(code) ? code : null);

  // Browser tags to one of ours: zh-TW -> zh-hant, es-MX -> es-419, no -> nb, pt -> pt-br.
  const match = (tag) => {
    const t = tag.toLowerCase();
    const [lang, ...rest] = t.split("-");
    if (has(t)) return t;
    if (lang === "zh") {
      if (rest.includes("hant") || rest.some((r) => ["tw", "hk", "mo"].includes(r))) return has("zh-hant");
      return has("zh-hans");
    }
    if (lang === "pt") return rest.includes("pt") ? has("pt-pt") : has("pt-br");
    if (lang === "es") return rest.length && !rest.includes("es") ? has("es-419") || has("es") : has("es") || has("es-419");
    if (lang === "no" || lang === "nn" || lang === "nb") return has("nb");
    return has(lang);
  };

  const wanted = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
  let target = null;
  for (const tag of wanted) {
    if (!tag) continue;
    const m = match(tag);
    if (!m) continue;
    if (m !== current) target = m;
    break; // the reader's first language we have; if it's this page's, there's nothing to offer
  }
  if (!target) return;

  const link = document.querySelector(`.lang-switch a[hreflang="${target}" i][data-offer]`);
  if (!link) return;
  const lang = link.getAttribute("lang");
  const text = note.querySelector(".lang-offer-text");
  const go = note.querySelector(".lang-offer-go");
  const closeButton = note.querySelector(".lang-offer-close");
  text.textContent = link.dataset.offer;
  go.textContent = link.dataset.switch;
  go.href = pages.get(target) + location.hash;
  go.setAttribute("hreflang", lang);
  closeButton.setAttribute("aria-label", link.dataset.dismiss);
  closeButton.textContent = "×";
  note.setAttribute("lang", lang);
  note.setAttribute("dir", link.querySelector("[dir]")?.getAttribute("dir") || "ltr");
  note.hidden = false;
  // Point the nub at the globe.
  const globe = document.querySelector(".ls-header summary svg");
  const aim = () => {
    if (!globe || note.hidden) return;
    const g = globe.getBoundingClientRect();
    const n = note.getBoundingClientRect();
    const centre = g.left + g.width / 2;
    const rtlPage = getComputedStyle(document.documentElement).direction === "rtl";
    note.style.setProperty("--nub", `${Math.round(rtlPage ? centre - n.left : n.right - centre)}px`);
  };
  aim();
  window.addEventListener("resize", aim, { passive: true });
  closeButton.addEventListener("click", () => {
    note.hidden = true;
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* private mode or storage blocked: the offer simply comes back next time */
    }
  });
})();
