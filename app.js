// Verioax PWA shell: shows the hosted Verioax app full-window, a loading / waking-up / offline screen until it has loaded,
// and keeps this small shell up to date. Scans, sign-in and everything you type happen in the app itself; nothing from it
// is read, stored or cached here.
(function () {
  "use strict";
  var frame = document.getElementById("app");
  var status = document.getElementById("status");
  var title = document.getElementById("status-title");
  var text = document.getElementById("status-text");
  var retry = document.getElementById("retry");
  var spinner = document.getElementById("spinner");
  var loaded = false;
  var timers = [];

  function show(heading, message, canRetry, busy) {
    title.textContent = heading;
    text.textContent = message;
    retry.hidden = !canRetry;
    spinner.hidden = !busy;
    status.hidden = false;
  }

  function start() {
    loaded = false;
    timers.forEach(clearTimeout);
    timers = [];
    if (!navigator.onLine) {
      show("You're offline", "Verioax needs an internet connection to check messages, links and files. It will continue as soon as you're back online.", true, false);
      return;
    }
    show("Verioax", "Starting up...", false, true);
    // the free hosting puts the app to sleep when nobody uses it; waking it can take up to a minute
    timers.push(setTimeout(function () { if (!loaded) { show("Waking up Verioax", "The server was asleep and is starting again. This can take up to a minute - please keep this window open.", false, true); } }, 12000));
    timers.push(setTimeout(function () { if (!loaded) { show("Still starting", "This is taking longer than usual. Check your connection, then try again.", true, false); } }, 90000));
    frame.src = frame.getAttribute("data-src");
  }

  frame.addEventListener("load", function () {
    if (!frame.getAttribute("src")) { return; }
    loaded = true;
    timers.forEach(clearTimeout);
    status.hidden = true;
    document.body.classList.add("app-ready");
  });
  retry.addEventListener("click", start);
  window.addEventListener("online", function () { if (!loaded) { start(); } });
  window.addEventListener("offline", function () { if (!loaded) { start(); } });
  start();

  // ---- keep the shell current: check for a new version on every start and hourly; a new version takes over at once
  if ("serviceWorker" in navigator) {
    var banner = document.getElementById("update");
    document.getElementById("update-reload").addEventListener("click", function () { location.reload(); });
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (reg) {
      reg.update();
      setInterval(function () { reg.update(); }, 60 * 60 * 1000);
    }).catch(function () { /* the app works without the service worker */ });
    var refreshed = false;
    var hadController = !!navigator.serviceWorker.controller;      // false on the very first visit: installing isn't an update
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (refreshed || !hadController) { return; }
      refreshed = true;
      if (!document.body.classList.contains("app-ready")) { location.reload(); }   // nothing in use yet: reload straight away
      else { banner.hidden = false; }                                                // don't interrupt someone mid-scan
    });
  }
})();
