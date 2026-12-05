/* ============================================================
   AXIOM CAPITAL CLUB — interactions
   ============================================================ */

(() => {
  "use strict";

  const html = document.documentElement;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- header, progress, active nav ---------- */

  const header = document.getElementById("site-header");
  const progressBar = document.getElementById("scroll-progress-bar");
  const parallaxItems = Array.from(document.querySelectorAll("[data-parallax]"));
  let scrollTick = false;

  const updateScrollUI = () => {
    const y = window.scrollY;

    if (header) header.classList.toggle("is-scrolled", y > 18);

    if (progressBar) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      progressBar.style.transform = `scaleX(${progress})`;
    }

    if (!reduceMotion && window.innerWidth > 1080) {
      parallaxItems.forEach((item) => {
        const rect = item.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const offset = (window.innerHeight / 2 - center) * parseFloat(item.dataset.parallax || 0);
        const clamped = Math.max(-70, Math.min(70, offset));
        item.style.transform = `translate3d(0, ${clamped.toFixed(2)}px, 0)`;
      });
    } else {
      parallaxItems.forEach((item) => {
        item.style.transform = "";
      });
    }

    scrollTick = false;
  };

  const requestScrollUpdate = () => {
    if (!scrollTick) {
      scrollTick = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  };

  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });
  updateScrollUI();

  /* ---------- reveal on scroll ---------- */

  const revealItems = document.querySelectorAll(".reveal");

  revealItems.forEach((item) => {
    const delay = Number(item.dataset.delay || 0);
    if (delay) item.style.setProperty("--reveal-delay", `${delay}ms`);
  });

  if ("IntersectionObserver" in window && !reduceMotion) {
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("is-in");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.1, rootMargin: "0px 0px -7% 0px" }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-in"));
  }

  /* ---------- animated counters ---------- */

  const counters = Array.from(document.querySelectorAll("[data-count]"));

  const formatCounter = (value, decimals) => {
    const rounded = decimals > 0 ? Number(value.toFixed(decimals)) : Math.round(value);
    return rounded.toLocaleString("ru-RU", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  const animateCounter = (el) => {
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;

    const text = el.textContent.trim();
    const decimals = el.dataset.decimals !== undefined
      ? Number(el.dataset.decimals)
      : (text.includes(",") || text.includes(".") ? 1 : 0);

    if (reduceMotion) {
      el.textContent = formatCounter(target, decimals);
      return;
    }

    const duration = 1700;
    const start = performance.now();

    const tick = (now) => {
      const elapsed = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - elapsed, 4);
      el.textContent = formatCounter(target * eased, decimals);
      if (elapsed < 1) window.requestAnimationFrame(tick);
      else el.textContent = formatCounter(target, decimals);
    };

    window.requestAnimationFrame(tick);
  };

  if (counters.length) {
    counters.forEach((el) => {
      if (!reduceMotion) el.textContent = "0";
    });

    if ("IntersectionObserver" in window) {
      const counterObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            animateCounter(entry.target);
            counterObserver.unobserve(entry.target);
          });
        },
        { threshold: 0.6 }
      );

      counters.forEach((el) => counterObserver.observe(el));
    } else {
      counters.forEach(animateCounter);
    }
  }

  /* ---------- mobile menu ---------- */

  const menuToggle = document.querySelector(".menu-toggle");
  const mobileMenu = document.getElementById("mobile-menu");
  const mobileLinks = mobileMenu ? mobileMenu.querySelectorAll("a") : [];

  const setMenu = (open) => {
    if (!menuToggle || !mobileMenu) return;

    document.body.classList.toggle("menu-open", open);
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    mobileMenu.setAttribute("aria-hidden", String(!open));

    if (open) {
      const firstLink = mobileMenu.querySelector("a");
      if (firstLink) window.setTimeout(() => firstLink.focus(), 340);
    }
  };

  if (menuToggle) {
    menuToggle.addEventListener("click", () => {
      setMenu(!document.body.classList.contains("menu-open"));
    });
  }

  mobileLinks.forEach((link) => {
    link.addEventListener("click", () => setMenu(false));
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("menu-open")) {
      setMenu(false);
      if (menuToggle) menuToggle.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 900 && document.body.classList.contains("menu-open")) {
      setMenu(false);
    }
  });

  /* ---------- FAQ accordion ---------- */

  const faqItems = Array.from(document.querySelectorAll(".faq-item"));

  const setFaqState = (item, open) => {
    const trigger = item.querySelector(".faq-trigger");
    const body = item.querySelector(".faq-body");
    if (!trigger || !body) return;

    item.classList.toggle("is-open", open);
    trigger.setAttribute("aria-expanded", String(open));
    body.setAttribute("aria-hidden", String(!open));

    if ("inert" in HTMLElement.prototype) {
      body.inert = !open;
    }
  };

  faqItems.forEach((item) => {
    const trigger = item.querySelector(".faq-trigger");
    if (!trigger) return;

    setFaqState(item, item.classList.contains("is-open"));

    trigger.addEventListener("click", () => {
      const isOpen = item.classList.contains("is-open");

      faqItems.forEach((other) => {
        if (other !== item) setFaqState(other, false);
      });

      setFaqState(item, !isOpen);
    });
  });

  /* ---------- active navigation ---------- */

  const navLinks = Array.from(document.querySelectorAll(".nav a[data-nav]"));
  const sections = navLinks
    .map((link) => document.getElementById(link.dataset.nav))
    .filter(Boolean);

  if ("IntersectionObserver" in window && sections.length) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.id;
          navLinks.forEach((link) => {
            link.classList.toggle("is-active", link.dataset.nav === id);
          });
        });
      },
      { rootMargin: "-42% 0px -52% 0px", threshold: 0 }
    );

    sections.forEach((section) => sectionObserver.observe(section));
  }

  /* ---------- hero pointer glow ---------- */

  const hero = document.querySelector(".hero");

  if (hero && finePointer && !reduceMotion) {
    let pointerTick = false;
    let pointerX = 72;
    let pointerY = 34;

    hero.addEventListener(
      "pointermove",
      (event) => {
        const rect = hero.getBoundingClientRect();
        pointerX = ((event.clientX - rect.left) / rect.width) * 100;
        pointerY = ((event.clientY - rect.top) / rect.height) * 100;

        if (!pointerTick) {
          pointerTick = true;
          window.requestAnimationFrame(() => {
            hero.style.setProperty("--mx", `${pointerX.toFixed(2)}%`);
            hero.style.setProperty("--my", `${pointerY.toFixed(2)}%`);
            pointerTick = false;
          });
        }
      },
      { passive: true }
    );
  }

  /* ---------- year in footer (if present) ---------- */

  const yearNodes = document.querySelectorAll("[data-year]");
  yearNodes.forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });
})();
