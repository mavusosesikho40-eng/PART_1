// Rand Training College — shared behaviour

(function () {
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");

  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });

    nav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }
})();

// Adds a shadow to the sticky header once the page has scrolled,
// so it reads as raised above the content instead of flat against it.
(function () {
  var header = document.querySelector(".site-header");
  if (!header) return;

  function onScroll() {
    header.classList.toggle("scrolled", window.scrollY > 8);
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
})();

// Where the forms send submissions.
// FORMS_ENDPOINT is the Google Apps Script web app that handles the forms: it
// saves each submission to the admissions Google Sheet and emails an alert to
// info@randtrainingcollege.co.za. If the script can't be reached or can't save,
// the form posts to Formspree (each form's action) instead, so nothing is lost.
// Leave it empty to send every form straight to Formspree.
var FORMS_ENDPOINT = "https://script.google.com/macros/s/AKfycbz-rSQ8IJkI4WZwVY81AenbZZtHkUmh8bb2x6zwqY4OckSkv3hz3vRMBHK3Zh2H_02q/exec";
var FORMS_TIMEOUT_MS = 20000;
var FORM_ERROR = "Something went wrong sending this. Please try again, or email us directly.";
var pageOpenedAt = Date.now();

// Client-side validation first, then the submission is sent with fetch
// so the page can show an inline success/error message instead of a
// full-page redirect.
function validateForm(form) {
  var valid = true;
  var fields = form.querySelectorAll("[required]");

  fields.forEach(function (field) {
    var errorEl = document.getElementById(field.id + "-error");
    var fieldValid = field.checkValidity();

    if (!fieldValid) {
      valid = false;
      field.classList.add("invalid");
      if (errorEl) errorEl.classList.add("show");
    } else {
      field.classList.remove("invalid");
      if (errorEl) errorEl.classList.remove("show");
    }
  });

  return valid;
}

// Sends the form and resolves to { ok: true } or { ok: false, message }.
// Rejects only when nothing could be sent at all (e.g. no connection).
function submitForm(form) {
  if (!FORMS_ENDPOINT) return postToFormspree(form);
  return postToSheet(form).catch(function () {
    // The Google script couldn't be reached or couldn't save it:
    // send it to Formspree instead so the submission isn't lost.
    return postToFormspree(form);
  });
}

function postToSheet(form) {
  var body = new URLSearchParams();
  new FormData(form).forEach(function (value, key) { body.append(key, value); });
  body.append("_elapsed", String(Math.round((Date.now() - pageOpenedAt) / 1000)));
  body.append("page", window.location.pathname);

  var controller = typeof AbortController === "function" ? new AbortController() : null;
  var timer = controller ? setTimeout(function () { controller.abort(); }, FORMS_TIMEOUT_MS) : null;

  // A plain form-encoded POST with no custom headers, which Google's
  // web apps accept from other sites.
  return fetch(FORMS_ENDPOINT, {
    method: "POST",
    body: body,
    signal: controller ? controller.signal : undefined
  })
    .then(function (response) {
      if (!response.ok) throw new Error("Form handler returned " + response.status);
      return response.json();
    })
    .then(function (data) {
      if (data && data.ok) return { ok: true };
      if (data && data.error && !data.fallback) return { ok: false, message: data.error };
      throw new Error("Form handler could not save the submission");
    })
    .finally(function () {
      if (timer) clearTimeout(timer);
    });
}

function postToFormspree(form) {
  return fetch(form.action, {
    method: "POST",
    body: new FormData(form),
    headers: { Accept: "application/json" }
  }).then(function (response) {
    if (response.ok) return { ok: true };
    return response.json().catch(function () { return null; }).then(function (data) {
      return {
        ok: false,
        message: data && data.errors && data.errors.length
          ? data.errors.map(function (e) { return e.message; }).join(" ")
          : FORM_ERROR
      };
    });
  });
}

function wireForm(formId, statusMessage, onSuccess) {
  var form = document.getElementById(formId);
  if (!form) return;

  // The status message sits just above the form, inside the same card.
  var container = form.closest(".form-card") || form.parentNode;
  var status = form.querySelector(".form-status") || container.querySelector(".form-status");
  var submitBtn = form.querySelector('button[type="submit"]');
  var submitLabel = submitBtn ? submitBtn.textContent : "";

  function showStatus(message, isSuccess) {
    if (!status) return;
    status.textContent = message;
    status.classList.toggle("success", !!isSuccess);
    status.classList.add("show");

    // On long forms the message can be above the screen after pressing the
    // button at the bottom, so bring it into view.
    var rect = status.getBoundingClientRect();
    if (rect.top < 0 || rect.bottom > window.innerHeight) {
      var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      status.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
    }
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    if (!validateForm(form)) {
      showStatus("Please fix the highlighted fields and try again.", false);
      var firstInvalid = form.querySelector(".invalid");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    if (status) status.classList.remove("show", "success");
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = "Sending…";
    }

    submitForm(form)
      .then(function (result) {
        if (result.ok) {
          showStatus(statusMessage, true);
          form.reset();
          if (typeof onSuccess === "function") onSuccess();
          return;
        }
        showStatus(result.message || FORM_ERROR, false);
      })
      .catch(function () {
        showStatus("Something went wrong sending this. Please check your connection and try again.", false);
      })
      .finally(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = submitLabel;
        }
      });
  });

  form.querySelectorAll("[required]").forEach(function (field) {
    field.addEventListener("blur", function () {
      var errorEl = document.getElementById(field.id + "-error");
      if (field.checkValidity()) {
        field.classList.remove("invalid");
        if (errorEl) errorEl.classList.remove("show");
      }
    });
  });
}

// Quick finder on the homepage jumps straight to the matching
// faculty section on the Academics page instead of just submitting
// a query string it has no backend to read.
function wireQuickFinder() {
  var form = document.querySelector(".quick-finder-inner");
  if (!form) return;

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var faculty = form.querySelector("#qf-faculty").value;
    window.location.href = faculty ? "academics.html#" + faculty : "academics.html";
  });
}

// Progressive disclosure: a "+ Add more details" toggle that reveals an
// optional block of fields only when the user actually wants them, instead
// of showing every field — required and optional — all at once.
function wireDisclosureToggle(toggleId, panelId) {
  var toggle = document.getElementById(toggleId);
  var panel = document.getElementById(panelId);
  if (!toggle || !panel) return;

  toggle.addEventListener("click", function () {
    var expanded = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!expanded));
    panel.hidden = expanded;
    toggle.textContent = expanded ? toggle.dataset.closedLabel : toggle.dataset.openLabel;
  });
}

document.addEventListener("DOMContentLoaded", function () {
  wireQuickFinder();
  wireForm(
    "contact-form",
    "Thank you — your message has been received. Our office will reply within two working days."
  );
  wireForm(
    "application-form",
    "Thank you — your application has been received. Our admissions office will contact you about your documents and next steps."
  );
  wireForm(
    "quick-apply-form",
    "Thanks! We've got your details and will be in touch on WhatsApp and email shortly with programme info and next steps.",
    function () {
      var info = document.getElementById("qa-success-info");
      if (info) info.hidden = false;
    }
  );
  wireDisclosureToggle("app-more-toggle", "app-more-panel");

  var yearEl = document.getElementById("current-year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
});

// Gallery lightbox: opens the full-size photo in a <dialog>, with
// previous/next buttons, arrow keys and Esc. Focus returns to the
// thumbnail that opened it.
(function () {
  var items = Array.prototype.slice.call(document.querySelectorAll(".gallery-item"));
  var box = document.querySelector(".lightbox");
  if (!items.length || !box || typeof box.showModal !== "function") return;

  var img = box.querySelector("img");
  var count = box.querySelector(".lightbox-count");
  var current = 0;
  var opener = null;

  function show(i) {
    current = (i + items.length) % items.length;
    var thumb = items[current].querySelector("img");
    img.src = items[current].getAttribute("data-full");
    img.alt = thumb.alt;
    count.textContent = "Photo " + (current + 1) + " of " + items.length;
  }

  items.forEach(function (item, i) {
    item.addEventListener("click", function () {
      opener = item;
      show(i);
      box.showModal();
    });
  });

  box.querySelector(".lightbox-prev").addEventListener("click", function () { show(current - 1); });
  box.querySelector(".lightbox-next").addEventListener("click", function () { show(current + 1); });
  box.querySelector(".lightbox-close").addEventListener("click", function () { box.close(); });

  box.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
    if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
  });
  box.addEventListener("click", function (e) {
    if (e.target === box) box.close();
  });
  box.addEventListener("close", function () {
    img.removeAttribute("src");
    if (opener) opener.focus();
  });
})();
