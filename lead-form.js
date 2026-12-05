/* ============================================================
   AXIOM CAPITAL CLUB — contact stubs, lead form, Google Sheets
   ============================================================ */

(() => {
  "use strict";

  /* ------------------------------------------------------------------
     НАСТРОЙКИ
     1. Вставьте URL веб-приложения Google Apps Script в
        GOOGLE_SHEETS_ENDPOINT (инструкция — GOOGLE_SHEETS_SETUP.md).
     2. Пока поле пустое, форма работает в демо-режиме: заявка
        сохраняется в localStorage, а в консоль выводится payload.
     3. CONTACT_STUBS_ENABLED = false отключает заглушки Telegram/email.
     ------------------------------------------------------------------ */

  const GOOGLE_SHEETS_ENDPOINT = "https://script.google.com/macros/s/AKfycbzdJpbE0E2HQsXbwvIL1hlPimFohgU850sTlnNJWv5zvGr4v8QTIUsyGxefJ3uHe9Qk/exec";
  const CONTACT_STUBS_ENABLED = true;
  const DEMO_LEADS_KEY = "axiom-demo-leads";

  const stubMessage = "Заявка принята";

  /* ---------- toast ---------- */

  let toastTimer = 0;

  const ensureToast = () => {
    let toast = document.getElementById("site-toast");

    if (!toast) {
      toast = document.createElement("div");
      toast.id = "site-toast";
      toast.className = "site-toast";
      toast.setAttribute("role", "status");
      toast.setAttribute("aria-live", "polite");
      toast.setAttribute("aria-atomic", "true");
      toast.innerHTML =
        '<span class="site-toast-dot" aria-hidden="true"></span>' +
        '<span class="site-toast-text"></span>';
      document.body.appendChild(toast);
    }

    if (!toast.querySelector(".site-toast-text")) {
      const text = document.createElement("span");
      text.className = "site-toast-text";
      toast.appendChild(text);
    }

    return toast;
  };

  const showToast = (message) => {
    const toast = ensureToast();
    const text = toast.querySelector(".site-toast-text");

    if (text) text.textContent = message;
    toast.classList.add("is-visible");

    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toast.classList.remove("is-visible");
    }, 3800);
  };

  /* ---------- заглушки Telegram / email ---------- */

  const setupContactStubs = () => {
    if (!CONTACT_STUBS_ENABLED) return;

    const telegramLinks = document.querySelectorAll(
      'a[href*="t.me"], [data-telegram-stub]'
    );
    const emailLinks = document.querySelectorAll(
      'a[href^="mailto:"]:not([data-open-lead-form]), [data-mail-stub]'
    );

    const stubHandler = (event) => {
      event.preventDefault();
      showToast(stubMessage);
    };

    telegramLinks.forEach((link) => link.addEventListener("click", stubHandler));
    emailLinks.forEach((link) => link.addEventListener("click", stubHandler));
  };

  /* ---------- отправка в Google Sheets ---------- */

  const storeDemoLead = (payload) => {
    try {
      const raw = window.localStorage.getItem(DEMO_LEADS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const leads = Array.isArray(parsed) ? parsed : [];
      leads.push(payload);
      window.localStorage.setItem(
        DEMO_LEADS_KEY,
        JSON.stringify(leads.slice(-20))
      );
    } catch (error) {
      console.warn("[Axiom] Не удалось сохранить демо-заявку", error);
    }
  };

  const sendLeadToGoogleSheets = async (payload) => {
    if (!GOOGLE_SHEETS_ENDPOINT) {
      console.info(
        "[Axiom] Google Sheets не подключён. Демо-заявка:",
        payload
      );
      storeDemoLead(payload);
      await new Promise((resolve) => window.setTimeout(resolve, 600));
      return;
    }

    // Google Apps Script не отдаёт CORS-заголовки, поэтому отправляем
    // простой POST с safelisted Content-Type в режиме no-cors.
    await fetch(GOOGLE_SHEETS_ENDPOINT, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "text/plain;charset=utf-8",
      },
      body: JSON.stringify(payload),
      keepalive: true,
    });
  };

  /* ---------- форма заявки ---------- */

  const leadDialog = document.getElementById("lead-dialog");
  const leadForm = document.getElementById("lead-form");
  const leadFormView = document.getElementById("lead-form-view");
  const leadSuccess = document.getElementById("lead-success");
  const leadSubmit = document.getElementById("lead-submit");
  const leadStatus = document.getElementById("lead-form-status");
  const leadSubmitLabel = leadSubmit
    ? leadSubmit.querySelector(".lead-submit-label")
    : null;

  let lastLeadTrigger = null;

  const resetLeadDialog = () => {
    if (!leadDialog) return;

    leadDialog.setAttribute("aria-labelledby", "lead-dialog-title");
    leadDialog.setAttribute("aria-describedby", "lead-dialog-desc");

    if (leadFormView) leadFormView.hidden = false;
    if (leadSuccess) leadSuccess.hidden = true;
    if (leadForm) {
      leadForm.reset();
      leadForm.removeAttribute("aria-busy");
    }
    if (leadStatus) {
      leadStatus.hidden = true;
      leadStatus.textContent = "";
    }
    if (leadSubmit) leadSubmit.disabled = false;
    if (leadSubmitLabel) leadSubmitLabel.textContent = "Подать заявку";
  };

  const handleLeadDialogClosed = () => {
    document.body.classList.remove("modal-open");
    resetLeadDialog();

    if (lastLeadTrigger) {
      lastLeadTrigger.focus({ preventScroll: true });
    }
  };

  const closeLeadDialog = () => {
    if (!leadDialog) return;

    if (typeof leadDialog.close === "function" && leadDialog.open) {
      leadDialog.close();
      return;
    }

    leadDialog.removeAttribute("open");
    handleLeadDialogClosed();
  };

  const openLeadDialog = (trigger) => {
    if (!leadDialog) return;

    lastLeadTrigger = trigger || document.activeElement;
    resetLeadDialog();
    document.body.classList.add("modal-open");

    if (typeof leadDialog.showModal === "function") {
      if (!leadDialog.open) leadDialog.showModal();
    } else {
      leadDialog.setAttribute("open", "");
    }

    window.setTimeout(() => {
      const firstField = leadDialog.querySelector(
        "#lead-name, input:not([type='hidden']), select, textarea"
      );
      if (firstField) firstField.focus({ preventScroll: true });
    }, 60);
  };

  const setSubmitting = (isSubmitting) => {
    if (leadSubmit) {
      leadSubmit.disabled = isSubmitting;
      leadSubmit.setAttribute("aria-busy", String(isSubmitting));
    }
    if (leadForm) {
      leadForm.setAttribute("aria-busy", String(isSubmitting));
    }
    if (leadSubmitLabel) {
      leadSubmitLabel.textContent = isSubmitting
        ? "Отправляем…"
        : "Подать заявку";
    }
  };

  const showLeadError = (message) => {
    if (!leadStatus) return;
    leadStatus.textContent = message;
    leadStatus.hidden = false;
  };

  const showLeadSuccess = () => {
    if (!leadDialog) return;

    if (leadStatus) {
      leadStatus.hidden = true;
      leadStatus.textContent = "";
    }
    if (leadFormView) leadFormView.hidden = true;
    if (leadSuccess) {
      leadSuccess.hidden = false;
      leadDialog.setAttribute("aria-labelledby", "lead-success-title");
      leadDialog.removeAttribute("aria-describedby");
      leadDialog.scrollTop = 0;
      window.setTimeout(() => {
        leadSuccess.focus({ preventScroll: true });
      }, 60);
    }
  };

  if (leadDialog && leadForm) {
    document.querySelectorAll("[data-lead-close]").forEach((button) => {
      button.addEventListener("click", closeLeadDialog);
    });

    document.querySelectorAll("[data-open-lead-form]").forEach((trigger) => {
      trigger.addEventListener("click", (event) => {
        event.preventDefault();
        openLeadDialog(trigger);
      });
    });

    leadDialog.addEventListener("click", (event) => {
      if (event.target === leadDialog) closeLeadDialog();
    });

    leadDialog.addEventListener("close", handleLeadDialogClosed);

    leadForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      if (typeof leadForm.reportValidity === "function" && !leadForm.reportValidity()) {
        return;
      }

      const formData = new FormData(leadForm);
      const payload = {
        name: String(formData.get("name") || "").trim(),
        phone: String(formData.get("phone") || "").trim(),
        tariff: String(formData.get("tariff") || "").trim(),
        comment: String(formData.get("comment") || "").trim(),
        source: "Axiom Capital Club — landing",
        page: window.location.href,
        submittedAt: new Date().toISOString(),
      };

      // Honeypot: боты заполняют скрытое поле, люди — нет.
      if (String(formData.get("website") || "").trim()) {
        showLeadSuccess();
        return;
      }

      if (!payload.name || !payload.phone || !payload.tariff) {
        showLeadError("Заполните имя, телефон и тариф.");
        return;
      }

      if (leadStatus) {
        leadStatus.hidden = true;
        leadStatus.textContent = "";
      }
      setSubmitting(true);

      try {
        await sendLeadToGoogleSheets(payload);
        showLeadSuccess();
      } catch (error) {
        console.error("[Axiom] Не удалось отправить заявку", error);
        showLeadError(
          "Не удалось отправить заявку. Попробуйте ещё раз через минуту."
        );
      } finally {
        setSubmitting(false);
      }
    });
  }

  setupContactStubs();
})();
