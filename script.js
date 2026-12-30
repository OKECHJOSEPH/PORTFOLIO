(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var all = function (s) { return Array.prototype.slice.call(document.querySelectorAll(s)); };

  // Menu on small screens
  var top = $("#top"), menu = $(".menu-button"), nav = $("#site-nav");
  function setMenu(open) {
    top.classList.toggle("open", open);
    menu.setAttribute("aria-expanded", String(open));
    menu.textContent = open ? "Close" : "Menu";
  }
  menu.addEventListener("click", function () { setMenu(!top.classList.contains("open")); });
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && top.classList.contains("open")) { setMenu(false); menu.focus(); }
  });
  document.addEventListener("click", function (e) { if (!top.contains(e.target)) setMenu(false); });
  function moved() { top.classList.toggle("moved", window.scrollY > 10); }
  window.addEventListener("scroll", moved, { passive: true }); moved();

  // Parts come in as they are reached, and the menu marks where the reader is
  var items = all(".reveal, .jobs");
  if ("IntersectionObserver" in window) {
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("seen"); seen.unobserve(x.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    items.forEach(function (x) { seen.observe(x); });
    var links = {};
    all("#site-nav a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var here = new IntersectionObserver(function (list) {
      list.forEach(function (x) {
        var a = links[x.target.id]; if (!a) return;
        if (x.isIntersecting) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    all("main section").forEach(function (s) { here.observe(s); });
  } else items.forEach(function (x) { x.classList.add("seen"); });

  // Phones get the first six systems, then the rest on a tap
  var cards = $(".cards"), more = $("#more");
  if (window.matchMedia("(max-width: 640px)").matches) { cards.classList.add("short"); more.hidden = false; }
  more.addEventListener("click", function () {
    cards.classList.remove("short"); more.hidden = true;
    var next = cards.children[6]; if (next) $(".shot", next).focus({ preventScroll: true });
  });

  // Enlarge a picture
  var viewer = $("#viewer"), pic = $("img", viewer);
  all(".shot").forEach(function (b) {
    b.addEventListener("click", function () {
      pic.src = b.dataset.full; pic.alt = $("img", b).alt;
      $("#viewer-title").textContent = b.dataset.title;
      viewer.showModal();
    });
  });
  $("#viewer-close").addEventListener("click", function () { viewer.close(); });
  viewer.addEventListener("click", function (e) { if (e.target === viewer) viewer.close(); });

  // Copy the email address, so nobody needs a mail app
  all(".copy").forEach(function (b) {
    b.addEventListener("click", function () {
      var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy"; }, 2000); };
      var pick = function () { var r = document.createRange(); r.selectNodeContents($("#mail")); var s = getSelection(); s.removeAllRanges(); s.addRange(r); };
      if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copy).then(done, pick); else pick();
    });
  });

  // Send the message from the page itself. Without this script the form still posts in the ordinary way.
  var form = $("#message-form"), send = $("button[type=submit]", form), result = $("#form-result"), busy = false;
  function say(text, kind) { result.textContent = text; result.className = "result " + kind; }
  form.addEventListener("submit", function (e) {
    e.preventDefault(); if (busy) return;
    busy = true; send.disabled = true; send.textContent = "Sending"; say("", "");
    var stop = new AbortController(), timer = setTimeout(function () { stop.abort(); }, 20000);
    fetch(form.action, { method: "POST", body: new FormData(form), headers: { Accept: "application/json" }, signal: stop.signal })
      .then(function (r) {
        if (r.ok) return;
        return r.json().catch(function () { return {}; }).then(function (d) {
          var bad = (d.errors || []).some(function (x) { return x.field === "email"; });
          throw new Error(bad ? "email" : "refused");
        });
      })
      .then(function () { form.reset(); say("Your message has been sent. Thank you, I will reply by email.", "good"); })
      .catch(function (err) {
        say(err.message === "email" ? "That email address was not accepted. Please check it and send again."
          : navigator.onLine === false ? "You are offline. Your message is still here, so send it again when you have a connection."
          : "The message did not go. It is still here, so please try again, or write to " + $("#mail").textContent + ".", "bad");
      })
      .then(function () { clearTimeout(timer); busy = false; send.disabled = false; send.textContent = "Send message"; result.focus({ preventScroll: true }); result.scrollIntoView({ block: "nearest" }); });
  });
})();
