// Google Analytics on gallerymop.com, only after the visitor says yes (EU consent rules). Until then the
// script isn't loaded and no cookie is set. The choice is kept in localStorage ("gm-consent": yes | no) and
// can be changed with "Cookie settings" in the footer. Ads features and Google signals are always off.
(function () {
  var box = document.getElementById("consent");
  if (!box) return;
  var id = box.getAttribute("data-ga");
  var KEY = "gm-consent";
  var read = function () {
    try { return localStorage.getItem(KEY); } catch (e) { return null; }
  };
  var write = function (v) {
    try { localStorage.setItem(KEY, v); } catch (e) { /* private mode: asked again next visit */ }
  };

  var loaded = false;
  function load() {
    if (loaded || !id) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    gtag("consent", "default", { analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied" });
    gtag("js", new Date());
    gtag("config", id, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement("script");
    s.async = true;
    s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(id);
    document.head.appendChild(s);
  }

  // Declining after accepting: stop and remove the cookies Analytics set on this domain.
  function forget() {
    if (window.gtag) gtag("consent", "update", { analytics_storage: "denied" });
    document.cookie.split(";").forEach(function (c) {
      var name = c.split("=")[0].trim();
      if (name === "_ga" || name.indexOf("_ga_") === 0) {
        var host = location.hostname.replace(/^www\./, "");
        ["", "; domain=" + host, "; domain=." + host].forEach(function (d) {
          document.cookie = name + "=; Max-Age=0; path=/" + d;
        });
      }
    });
  }

  function show() {
    box.hidden = false;
    requestAnimationFrame(function () { box.classList.add("in"); });
  }
  function hide() {
    box.classList.remove("in");
    setTimeout(function () { box.hidden = true; }, 300);
  }

  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-consent]");
    if (!b) return;
    var yes = b.getAttribute("data-consent") === "yes";
    write(yes ? "yes" : "no");
    if (yes) load(); else forget();
    hide();
  });
  document.addEventListener("click", function (e) {
    if (e.target.closest("[data-consent-open]")) show();
  });

  // Not asked yet: the card waits for the first scroll, tap or key (or 4 s), so the first screen is the page
  // itself, not a banner over it. Nothing loads before a yes either way.
  function askSoon() {
    var asked = false;
    var events = ["scroll", "pointerdown", "keydown"];
    function ask() {
      if (asked) return;
      asked = true;
      events.forEach(function (n) { window.removeEventListener(n, ask, true); });
      show();
    }
    events.forEach(function (n) { window.addEventListener(n, ask, { capture: true, passive: true, once: true }); });
    setTimeout(ask, 4000);
  }

  var choice = read();
  if (choice === "yes") load();
  else if (choice !== "no") askSoon();
})();
