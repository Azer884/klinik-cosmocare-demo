/* Klinik Cosmocare (unofficial demo). Nothing typed here is stored or sent anywhere except the WhatsApp message the visitor chooses to open. */
(function () {
  "use strict";
  document.documentElement.classList.remove("no-js");
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var WA = "601153989533";
  var OPEN = 8 * 60 + 30, CLOSE = 22 * 60; // Mon–Sat, Malaysia time
  var DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  function myt() { // current time in Malaysia (UTC+8, no daylight saving)
    var now = new Date();
    return new Date(now.getTime() + now.getTimezoneOffset() * 60000 + 8 * 3600000);
  }
  function fmt(mins) {
    var h = Math.floor(mins / 60), m = mins % 60, ap = h >= 12 ? "PM" : "AM";
    h = h % 12 || 12;
    return h + (m ? ":" + String(m).padStart(2, "0") : "") + " " + ap;
  }
  function status() {
    var t = myt(), d = t.getDay(), mins = t.getHours() * 60 + t.getMinutes();
    if (d !== 0 && mins >= OPEN && mins < CLOSE) {
      var left = CLOSE - mins;
      return { open: true, text: left <= 60 ? "Open now, closing at 10 PM" : "Open now until 10 PM", day: d };
    }
    var next;
    if (d !== 0 && mins < OPEN) next = "today at " + fmt(OPEN);
    else if (d === 6 || d === 0) next = "Monday at " + fmt(OPEN);
    else next = "tomorrow at " + fmt(OPEN);
    return { open: false, text: "Closed now, opens " + next, day: d };
  }
  function paintStatus() {
    var s = status();
    document.querySelectorAll("[data-status]").forEach(function (el) {
      el.classList.toggle("is-open", s.open);
      var label = el.querySelector("[data-status-text]");
      if (label) label.textContent = s.text;
    });
    document.querySelectorAll(".week li").forEach(function (li) {
      li.classList.toggle("today", Number(li.dataset.day) === s.day);
      if (Number(li.dataset.day) === s.day) li.setAttribute("aria-current", "date"); else li.removeAttribute("aria-current");
    });
  }
  paintStatus();
  setInterval(paintStatus, 60000);

  /* Menu */
  var btn = document.querySelector(".menu-btn"), nav = document.getElementById("nav");
  if (btn && nav) {
    btn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      btn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && nav.classList.contains("open")) { nav.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); btn.focus(); }
    });
  }

  /* Scroll progress + heartbeat ribbon */
  var bar = document.querySelector(".progress");
  var ribbon = document.querySelector(".ribbon [data-draw]");
  var tip = document.querySelector(".ribbon .tip");
  var hero = document.querySelector(".hero");
  var len = 0, intro = reduce ? 1 : 0, introDone = reduce;
  if (ribbon) {
    len = ribbon.getTotalLength();
    ribbon.style.strokeDasharray = len;
    ribbon.style.strokeDashoffset = reduce ? 0 : len;
  }
  function drawRibbon() {
    if (!ribbon) return;
    var r = hero.getBoundingClientRect();
    var scrolled = Math.min(Math.max(-r.top / Math.max(r.height * 0.6, 1), 0), 1);
    var shown = reduce ? 1 : (introDone ? 0.6 : intro * 0.6) + scrolled * 0.4;
    ribbon.style.strokeDashoffset = len * (1 - shown);
    if (tip) {
      var pt = ribbon.getPointAtLength(len * shown);
      tip.setAttribute("cx", pt.x); tip.setAttribute("cy", pt.y);
      tip.style.opacity = shown >= 0.999 ? 0 : 1;
    }
  }
  function onScroll() {
    var h = document.documentElement;
    var max = h.scrollHeight - innerHeight;
    if (bar) bar.style.setProperty("--p", max > 0 ? (scrollY / max).toFixed(4) : 0);
    drawRibbon();
  }
  if (ribbon && !reduce) {
    var start = null;
    requestAnimationFrame(function step(ts) {
      if (start === null) start = ts;
      var p = Math.min((ts - start) / 1800, 1);
      intro = 1 - Math.pow(1 - p, 3);
      drawRibbon();
      if (p < 1) requestAnimationFrame(step); else { introDone = true; drawRibbon(); }
    });
  }
  addEventListener("scroll", function () { requestAnimationFrame(onScroll); }, { passive: true });
  addEventListener("resize", onScroll);
  onScroll();

  /* Inner-page trace draws once */
  document.querySelectorAll(".trace path").forEach(function (p) {
    if (reduce) return;
    var l = p.getTotalLength();
    p.style.strokeDasharray = l; p.style.strokeDashoffset = l;
    p.getBoundingClientRect();
    p.style.transition = "stroke-dashoffset 1.6s cubic-bezier(.4,.1,.2,1) .2s";
    requestAnimationFrame(function () { p.style.strokeDashoffset = 0; });
  });

  /* Reveal */
  var items = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduce) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (el) { io.observe(el); });
  } else items.forEach(function (el) { el.classList.add("in"); });

  /* Queue request form: builds a WhatsApp message, stores nothing */
  var form = document.getElementById("request-form");
  if (form) {
    var date = form.elements.day;
    var t = myt();
    var iso = function (d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
    date.min = iso(t);
    var preset = new URLSearchParams(location.search).get("for");
    if (preset && form.elements.reason) {
      Array.prototype.forEach.call(form.elements.reason.options, function (o) { if (o.value === preset) o.selected = true; });
    }
    function setErr(name, msg) {
      var el = form.elements[name], box = document.getElementById(name + "-error");
      var target = el.length && !el.tagName ? el[0] : el;
      if (msg) { target.setAttribute("aria-invalid", "true"); box.textContent = msg; }
      else { target.removeAttribute("aria-invalid"); box.textContent = ""; }
      return !msg;
    }
    function check(name) {
      var v = form.elements[name].value.trim();
      if (name === "name") return setErr("name", v ? "" : "Enter the patient's name so the clinic knows who is coming.");
      if (name === "reason") return setErr("reason", v ? "" : "Choose what the visit is for.");
      if (name === "day") {
        if (!v) return setErr("day", "Choose the day you'd like to come.");
        var d = new Date(v + "T12:00:00");
        if (d.getDay() === 0) return setErr("day", "The clinic is closed on Sundays. Choose Monday to Saturday.");
        if (v < date.min) return setErr("day", "Choose today or a later day.");
        return setErr("day", "");
      }
      if (name === "slot") return setErr("slot", v ? "" : "Choose a time of day.");
      return true;
    }
    ["name", "reason", "day", "slot"].forEach(function (n) {
      var el = form.elements[n];
      (el.length && !el.tagName ? Array.prototype.slice.call(el) : [el]).forEach(function (x) {
        x.addEventListener("change", function () { check(n); });
        if (x.tagName === "INPUT" && x.type === "text") x.addEventListener("blur", function () { check(n); });
      });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = ["name", "reason", "day", "slot"].map(check);
      var first = ["name", "reason", "day", "slot"].filter(function (n, i) { return !ok[i]; })[0];
      if (first) {
        var f = form.elements[first]; (f.length && !f.tagName ? f[0] : f).focus();
        return;
      }
      var who = form.querySelector("input[name=who]:checked");
      var d = new Date(form.elements.day.value + "T12:00:00");
      var dayText = DAYS[d.getDay()] + " " + d.getDate() + " " + d.toLocaleString("en-GB", { month: "long" });
      var lines = [
        "Hi Klinik Cosmocare, I'd like to request a queue spot.",
        "",
        "Name: " + form.elements.name.value.trim(),
        "For: " + (who ? who.value : "Myself"),
        "Reason: " + form.elements.reason.value,
        "Preferred day: " + dayText,
        "Preferred time: " + form.elements.slot.value
      ];
      var panel = form.elements.panel.value.trim();
      if (panel) lines.push("Panel / company: " + panel);
      var notes = form.elements.notes.value.trim();
      if (notes) lines.push("Note: " + notes);
      lines.push("", "Please let me know if this time works. Thank you.");
      var url = "https://wa.me/" + WA + "?text=" + encodeURIComponent(lines.join("\n"));
      document.getElementById("sent").classList.add("show");
      var win = window.open(url, "_blank");
      if (win) win.opener = null; else location.href = url;
    });
  }

  var y = document.getElementById("year");
  if (y) y.textContent = myt().getFullYear();
})();
