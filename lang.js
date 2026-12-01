// gallerymop.com: if the browser prefers a language this page also exists in, offer it in a small note.
// Never redirects. Closing the note is remembered in this browser only (localStorage); nothing is sent anywhere.
(() => {
  // The language switcher is a native <details>; Escape closes it and returns focus to its summary.
  document.querySelectorAll(".lang-switch").forEach((sw) => {
    sw.addEventListener("keydown", (e) => {
      if (e.key !== "Escape" || !sw.open) return;
      sw.open = false;
      sw.querySelector("summary").focus();
    });
  });
  // A click anywhere else closes it, like a menu.
  document.addEventListener("click", (e) => {
    document.querySelectorAll(".lang-switch[open]").forEach((sw) => {
      if (!sw.contains(e.target)) sw.open = false;
    });
  });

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

  const link = document.querySelector(`.lang-switch a[hreflang="${target}" i]`);
  if (!link) return;
  const lang = link.getAttribute("lang");
  const text = note.querySelector(".lang-note-text");
  const go = note.querySelector(".lang-note-go");
  const close = note.querySelector(".lang-note-close");
  text.textContent = link.dataset.offer;
  go.textContent = link.dataset.switch;
  go.href = pages.get(target) + location.hash;
  go.setAttribute("hreflang", lang);
  close.setAttribute("aria-label", link.dataset.dismiss);
  close.textContent = "×";
  note.setAttribute("lang", lang);
  if (link.getAttribute("dir")) note.setAttribute("dir", link.getAttribute("dir"));
  note.hidden = false;
  close.addEventListener("click", () => {
    note.hidden = true;
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      /* private mode or storage blocked: the note simply comes back next time */
    }
  });
})();
