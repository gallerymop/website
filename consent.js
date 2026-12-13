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

  // Not asked yet: the card waits until the visitor scrolls past the hero's App Store button (or presses a key),
  // so it never covers the first screen or the button itself. Pages without that marker ask on the first scroll.
  // Nothing loads before a yes either way.
  function askSoon() {
    var asked = false;
    var mark = document.querySelector("[data-getbar-after]");
    function ask() {
      if (asked) return;
      if (mark && mark.getBoundingClientRect().bottom > 0) return;
      asked = true;
      window.removeEventListener("scroll", ask, true);
      window.removeEventListener("keydown", ask, true);
      show();
    }
    window.addEventListener("scroll", ask, { capture: true, passive: true });
    window.addEventListener("keydown", function key() {
      window.removeEventListener("keydown", key, true);
      mark = null;
      ask();
    }, true);
  }

  // With consent only: which App Store or Google Play button was used (placement from data-ct), never anything else.
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href*="apps.apple.com"], a[href*="play.google.com/store/apps"]');
    if (a && loaded && window.gtag) gtag("event", a.href.indexOf("play.google.com") > -1 ? "play_store_click" : "app_store_click", { placement: a.getAttribute("data-ct") || "other" });
  });

  var choice = read();
  if (choice === "yes") load();
  else if (choice !== "no") askSoon();
})();
