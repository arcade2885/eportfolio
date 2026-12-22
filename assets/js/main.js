/* =========================================================
   ePortfolio — Baptiste Grolaux
   Interactions : navigation, terminal, d20, DISC, onglets, quêtes
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Confort de lecture (grand texte + contraste) ---------- */
  const comfortToggle = $("#comfortToggle");
  const COMFORT_KEY = "eportfolio-comfort";
  function applyComfort(on) {
    document.documentElement.classList.toggle("comfort-mode", on);
    if (comfortToggle) {
      comfortToggle.setAttribute("aria-pressed", String(on));
      comfortToggle.setAttribute(
        "aria-label",
        (on ? "Désactiver" : "Activer") + " le confort de lecture : texte plus grand et contraste renforcé"
      );
    }
  }
  let comfortOn = false;
  try { comfortOn = window.localStorage.getItem(COMFORT_KEY) === "1"; } catch (e) { comfortOn = false; }
  applyComfort(comfortOn);
  if (comfortToggle) {
    comfortToggle.addEventListener("click", () => {
      comfortOn = !comfortOn;
      applyComfort(comfortOn);
      try { window.localStorage.setItem(COMFORT_KEY, comfortOn ? "1" : "0"); } catch (e) { /* stockage indisponible */ }
    });
  }

  /* ---------- Photo : tente assets/photo.jpg, sinon avatar SVG ---------- */
  const portrait = $("#portraitImg");
  if (portrait) {
    const probe = new Image();
    probe.onload = () => { portrait.src = "assets/photo.jpg"; };
    probe.src = "assets/photo.jpg";
  }

  /* ---------- En-tête : état scrollé + barre XP ---------- */
  const header = $("#siteHeader");
  const xpFill = $("#xpFill");
  function onScroll() {
    const y = window.scrollY || document.documentElement.scrollTop;
    if (header) header.classList.toggle("is-scrolled", y > 10);
    if (xpFill) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
      xpFill.style.width = (ratio * 100).toFixed(2) + "%";
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- Menu mobile ---------- */
  const navToggle = $("#navToggle");
  const mainNav = $("#mainNav");
  function closeNav() {
    if (!mainNav || !navToggle) return;
    mainNav.classList.remove("is-open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Ouvrir le menu");
  }
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", () => {
      const open = mainNav.classList.toggle("is-open");
      navToggle.setAttribute("aria-expanded", String(open));
      navToggle.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    });
    $$(".nav-link", mainNav).forEach((link) => link.addEventListener("click", closeNav));
    document.addEventListener("click", (e) => {
      if (!mainNav.contains(e.target) && !navToggle.contains(e.target)) closeNav();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeNav();
    });
  }

  /* ---------- Lien de navigation actif ---------- */
  const navLinks = $$(".nav-link");
  const sections = navLinks
    .map((l) => ({ link: l, section: $(l.getAttribute("href")) }))
    .filter((item) => item.section);

  if ("IntersectionObserver" in window && sections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const current = sections.find((s) => s.section === entry.target);
          if (!current) return;
          navLinks.forEach((l) => {
            const active = l === current.link;
            l.classList.toggle("is-active", active);
            if (active) l.setAttribute("aria-current", "true");
            else l.removeAttribute("aria-current");
          });
        });
      },
      { rootMargin: "-45% 0px -50% 0px", threshold: 0 }
    );
    sections.forEach((s) => navObserver.observe(s.section));
  }

  /* ---------- Terminal : effet machine à écrire ---------- */
  const typedLine = $("#typedLine");
  const typedCaret = $("#typedCaret");
  const terminalText = "whoami --profil";
  if (typedLine) {
    if (reduceMotion) {
      typedLine.textContent = terminalText;
    } else {
      let i = 0;
      const type = () => {
        typedLine.textContent = terminalText.slice(0, i);
        i += 1;
        if (i <= terminalText.length) {
          setTimeout(type, 85);
        } else if (typedCaret) {
          setTimeout(() => { typedCaret.style.display = "none"; }, 1400);
        }
      };
      setTimeout(type, 500);
    }
  }

  /* ---------- Pips de la fiche de personnage ---------- */
  $$(".pips").forEach((pips) => {
    const count = Math.max(0, Math.min(5, parseInt(pips.dataset.pips || "0", 10)));
    for (let i = 0; i < 5; i += 1) {
      const pip = document.createElement("i");
      if (i < count) pip.className = "on";
      pips.appendChild(pip);
    }
  });

  /* ---------- Mini-jeu : d20 de la caractéristique ---------- */
  const rolls = [
    { min: 20, max: 20, text: "<strong>20 naturel — coup critique !</strong> Aujourd'hui, ton écoute vaut +5 : tu captes ce que les autres ne disent pas." },
    { min: 16, max: 19, text: "<strong>{n}</strong> — Beau jet ! En équipe, tu es le pilier discret qui fait tenir le groupe." },
    { min: 12, max: 15, text: "<strong>{n}</strong> — Tu t'adaptes vite : famille, amis, travail… tu changes de casque sans perdre le fil." },
    { min: 9, max: 11, text: "<strong>{n}</strong> — Bon jet : pose une question, écoute la réponse, puis donne ton avis." },
    { min: 6, max: 8, text: "<strong>{n}</strong> — Tu apprends en faisant. Continue, l'XP monte à chaque projet." },
    { min: 3, max: 5, text: "<strong>{n}</strong> — Petit moment de doute ? Respire, découpe le problème et avance étape par étape." },
    { min: 2, max: 2, text: "<strong>{n}</strong> — Journée difficile ? Même un échec critique rapporte de l'expérience." },
    { min: 1, max: 1, text: "<strong>1 — échec critique…</strong> mais tu écoutes quand même les conseils du MJ. +1 en sagesse." }
  ];

  const dieVisual = $("#dieVisual");
  const diceResult = $("#diceResult");
  const diceText = $("#diceText");
  const rollBtn = $("#rollBtn");
  const rollBtnHero = $("#rollBtnHero");
  let rolling = false;

  function flashRoll() {
    if (rolling || !rollBtn) return;
    rolling = true;
    rollBtn.classList.remove("is-crit");
    diceResult.classList.remove("is-crit");
    rollBtn.classList.add("is-rolling");
    diceText.textContent = "Le dé tourne…";

    const spin = reduceMotion ? 150 : 750;
    const flicker = reduceMotion ? null : setInterval(() => {
      if (dieVisual) dieVisual.textContent = String(1 + Math.floor(Math.random() * 20));
    }, 70);

    setTimeout(() => {
      if (flicker) clearInterval(flicker);
      const n = 1 + Math.floor(Math.random() * 20);
      const entry = rolls.find((r) => n >= r.min && n <= r.max) || rolls[2];
      if (dieVisual) dieVisual.textContent = String(n);
      diceText.innerHTML = entry.text.replace("{n}", String(n));
      rollBtn.classList.remove("is-rolling");
      if (n === 20) {
        rollBtn.classList.add("is-crit");
        diceResult.classList.add("is-crit");
      }
      rolling = false;
    }, spin);
  }

  if (rollBtn) rollBtn.addEventListener("click", flashRoll);
  if (rollBtnHero) {
    rollBtnHero.addEventListener("click", () => {
      const band = $("#diceBand");
      if (band) band.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
      setTimeout(flashRoll, reduceMotion ? 0 : 420);
    });
  }

  /* ---------- Onglets accessibles (plusieurs groupes par page) ---------- */
  $$("[data-tabs]").forEach((group) => {
    const tabs = $$("[role='tab']", group);
    const panels = $$("[role='tabpanel']", group);
    if (!tabs.length || !panels.length) return;
    function activateTab(tab, focus) {
      tabs.forEach((t) => {
        const selected = t === tab;
        t.classList.toggle("is-active", selected);
        t.setAttribute("aria-selected", String(selected));
        t.tabIndex = selected ? 0 : -1;
      });
      panels.forEach((panel) => {
        const match = panel.id === tab.getAttribute("aria-controls");
        panel.classList.toggle("is-active", match);
        panel.hidden = !match;
      });
      if (focus) tab.focus();
    }
    tabs.forEach((tab, idx) => {
      tab.addEventListener("click", () => activateTab(tab, false));
      tab.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = tabs[(idx + 1) % tabs.length];
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = tabs[(idx - 1 + tabs.length) % tabs.length];
        if (e.key === "Home") next = tabs[0];
        if (e.key === "End") next = tabs[tabs.length - 1];
        if (next) {
          e.preventDefault();
          activateTab(next, true);
        }
      });
    });
  });

  /* ---------- Cartes de quête (expériences) ---------- */
  $$("[data-quest]").forEach((card) => {
    const head = $(".quest-card__head", card);
    const body = $(".quest-card__body", card);
    if (!head || !body) return;
    head.addEventListener("click", () => {
      const isOpen = head.getAttribute("aria-expanded") === "true";
      head.setAttribute("aria-expanded", String(!isOpen));
      card.classList.toggle("quest-card--open", !isOpen);
      body.hidden = isOpen;
    });
  });
})();
