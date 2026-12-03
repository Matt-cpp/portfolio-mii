/* ==========================================================================
   Portfolio de Matt — scripts
   JavaScript vanilla, aucune dépendance. Chargé avec `defer`.
   Sommaire :
     1. Textes (prêts pour une future version anglaise)
     2. Projets  ← c'est ici qu'on ajoute un projet
     3. Utilitaires
     4. Mii : image de secours, bulle, réactions
     5. Projets : génération des cartes
     6. Navigation : menu mobile, section active
     7. Thème clair / sombre
   ========================================================================== */

(function () {
  'use strict';

  /* ------------------------------------------------------------------------
     1. Textes
     Tous les textes générés par JS sont regroupés ici, par langue.
     Pour une version anglaise : ajouter une clé `en` avec les mêmes champs,
     puis passer <html lang="en"> sur la page anglaise.
     ------------------------------------------------------------------------ */
  const TEXTS = {
    fr: {
      greeting: "Salut, moi c'est Matt ! Étudiant en BUT Informatique, passionné de développement bas niveau.",
      reactions: [
        'Tu veux voir mes projets ?',
        'Je fais du C, du C++ et du Rust !',
        'Je cherche un stage de février à juin 2027 !',
        "J'ai passé 8 semaines chez SKF Aeroengine à automatiser des rapports Excel.",
        "Ce site tourne sur mon propre serveur.",
        'Pointeurs, mémoire, assembleur… ça ne me fait pas peur.',
        'I use Arch, btw.',
      ],
      menuOpen: 'Ouvrir le menu',
      menuClose: 'Fermer le menu',
      projectGithub: 'Code sur GitHub',
      projectDemo: 'Voir le projet',
      projectImageAlt: 'Capture d’écran du projet',
      projectEmptyTitle: 'Projet à venir',
      projectEmptyDesc: 'Un nouveau projet arrive bientôt ici.',
    },
  };

  const lang = document.documentElement.lang in TEXTS ? document.documentElement.lang : 'fr';
  const t = TEXTS[lang];

  /* ------------------------------------------------------------------------
     2. Projets
     Pour ajouter un projet, copier un objet et l'ajouter au tableau.
     Champs :
       title    (obligatoire) titre du projet
       context  (optionnel)   ex. « Stage · Entreprise · durée »
       description (obligatoire) 1 à 2 phrases
       tech     (obligatoire) liste des technologies, affichées en badges
       github   (optionnel)   URL du dépôt ; null pour ne rien afficher
       demo     (optionnel)   URL d'une démo ou du site ; null sinon
       image    (optionnel)   chemin d'une capture, ex. 'assets/projects/flocon.png'
       imageAlt (optionnel)   description de la capture (accessibilité)
       placeholder (optionnel) true = carte « emplacement libre »
     ------------------------------------------------------------------------ */
  const projects = [
    {
      title: 'FLOCON',
      context: 'Stage · SKF Aeroengine France · 8 semaines',
      description:
        "API REST qui automatise la génération de rapports Excel à partir des données industrielles du MES (système d'exécution de la production).",
      tech: ['Python', 'FastAPI', 'SQLite', 'Pandas'],
      github: null, // Code interne à l'entreprise : pas de lien public
      demo: null,
      image: null, // TODO : 'assets/projects/flocon.png' (capture anonymisée, si autorisée)
      imageAlt: "Capture d'écran de l'API FLOCON",
    },
    {
      title: 'Homeserver',
      context: 'Projet personnel',
      description:
        "PC d'occasion detourné en machine Linux pour y héberger des sites web et autres service.",
      tech: ['Matrix', 'Jellyfin', 'Linux', 'Docker', 'Administration réseau', 'Reverse proxy'],
      github: null, // TODO : URL du dépôt de configuration, s'il est public
      demo: null,
      image: null, // TODO : 'assets/projects/matrix.png'
      imageAlt: "Capture d'écran d'un client Matrix connecté au serveur",
    },
    {
      title: 'Mon projet',
      context: 'Projet universitaire',
      description: 'Ce que fait le projet, en une ou deux phrases.',
      tech: ['Rust'],
      github: 'https://github.com/TODO/mon-projet',
      demo: null,
      image: 'assets/projects/mon-projet.png',
      imageAlt: "Capture d'écran de mon projet",
    },
  ];

  /* ------------------------------------------------------------------------
     3. Utilitaires
     ------------------------------------------------------------------------ */
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => reducedMotionQuery.matches;

  /** Crée un élément avec des classes et un texte éventuels. */
  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /** Vérifie qu'une image existe, sans l'afficher. */
  function imageExists(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img.naturalWidth > 0);
      img.onerror = () => resolve(false);
      img.src = src;
    });
  }

  /* ------------------------------------------------------------------------
     4. Mii
     ------------------------------------------------------------------------ */
  const MII_SRC = 'assets/mii/mii.png';
  const MII_WAVE_SRC = 'assets/mii/mii-wave.png';
  /* Poses prises au clic : déposer les images dans assets/mii/ en les nommant
     mii-pose-1.png, mii-pose-2.png, mii-pose-3.png… (numérotation continue,
     sans trou). Elles sont détectées automatiquement ; mii-wave.png en fait
     aussi partie s'il existe. */
  const MII_POSE_PATTERN = (n) => `assets/mii/mii-pose-${n}.png`;
  const MII_POSE_MAX = 50;
  const MII_POSE_DURATION = 2000; // ms avant de revenir à la pose normale

  /* 4a. Image de secours : si mii.png est absent, on affiche le cercle gris
         « Mii ici » (géré en CSS par la classe .is-missing). */
  document.querySelectorAll('[data-mii-frame]').forEach((frame) => {
    const img = frame.querySelector('[data-mii-img]');
    if (!img) return;
    const markMissing = () => frame.classList.add('is-missing');
    // Le script est chargé en `defer` : l'image a peut-être déjà échoué.
    if (img.complete && img.naturalWidth === 0) markMissing();
    img.addEventListener('error', markMissing);
    img.addEventListener('load', () => frame.classList.remove('is-missing'));
  });

  /* 4b. Bulle de dialogue avec effet machine à écrire */
  const bubbleText = document.querySelector('[data-bubble-text]');
  const bubbleSr = document.querySelector('[data-bubble-sr]');
  let typingTimer = null;

  function say(message) {
    if (!bubbleText) return;
    clearTimeout(typingTimer);
    // Les lecteurs d'écran reçoivent la phrase entière en une fois.
    if (bubbleSr) bubbleSr.textContent = message;

    if (prefersReducedMotion()) {
      bubbleText.textContent = message;
      return;
    }

    // Array.from découpe correctement les caractères accentués / emoji.
    const chars = Array.from(message);
    let i = 0;
    bubbleText.textContent = '';
    (function typeNext() {
      bubbleText.textContent += chars[i];
      i += 1;
      if (i < chars.length) {
        // Petite pause après la ponctuation, pour un rythme plus naturel.
        const delay = /[.,!?…]/.test(chars[i - 1]) ? 220 : 35;
        typingTimer = setTimeout(typeNext, delay);
      }
    })();
  }

  /* 4c. Réactions au survol / clic */
  const miiButton = document.querySelector('[data-mii]');
  const miiImg = miiButton && miiButton.querySelector('[data-mii-img]');
  let hasWave = false;
  let lastReaction = -1;
  let lastReactionAt = 0;
  let waveTimer = null;
  let poses = [];
  let lastPose = -1;

  imageExists(MII_WAVE_SRC).then((exists) => {
    hasWave = exists;
    if (exists) poses.unshift(MII_WAVE_SRC);
  });

  // Détecte mii-pose-1.png, mii-pose-2.png… jusqu'au premier fichier absent.
  // imageExists précharge aussi les images : le changement de pose est instantané.
  (async function loadPoses() {
    for (let n = 1; n <= MII_POSE_MAX; n += 1) {
      const src = MII_POSE_PATTERN(n);
      if (!(await imageExists(src))) break;
      poses.push(src);
    }
  })();

  function pickPose() {
    let index;
    do {
      index = Math.floor(Math.random() * poses.length);
    } while (poses.length > 1 && index === lastPose);
    lastPose = index;
    return poses[index];
  }

  function showPose(src, duration) {
    clearTimeout(waveTimer);
    miiImg.src = src;
    waveTimer = setTimeout(() => { miiImg.src = MII_SRC; }, duration);
  }

  function pickReaction() {
    const list = t.reactions;
    let index;
    do {
      index = Math.floor(Math.random() * list.length);
    } while (list.length > 1 && index === lastReaction);
    lastReaction = index;
    return list[index];
  }

  function react(fromHover) {
    const now = Date.now();
    // Au survol, on limite la fréquence pour ne pas couper la bulle sans arrêt.
    if (fromHover && now - lastReactionAt < 2500) return;
    lastReactionAt = now;

    say(pickReaction());

    const frame = miiButton.querySelector('[data-mii-frame]');
    if (frame && frame.classList.contains('is-missing')) {
      bounce();
      return;
    }

    if (!fromHover && poses.length > 0 && miiImg) {
      // Au clic : une pose différente de la précédente, puis retour à la normale.
      showPose(pickPose(), MII_POSE_DURATION);
    } else if (hasWave && miiImg) {
      // Au survol : le Mii salue pendant 1,6 s, puis revient à sa pose normale.
      showPose(MII_WAVE_SRC, 1600);
    } else {
      bounce();
    }
  }

  function bounce() {
    if (prefersReducedMotion()) return;
    miiButton.classList.remove('is-bouncing');
    void miiButton.offsetWidth; // force le redémarrage de l'animation
    miiButton.classList.add('is-bouncing');
  }

  if (miiButton) {
    miiButton.addEventListener('click', () => react(false));
    miiButton.addEventListener('mouseenter', () => react(true));
    miiButton.addEventListener('animationend', () => miiButton.classList.remove('is-bouncing'));
  }

  // Message d'accueil, avec un léger délai pour laisser la page s'afficher.
  setTimeout(() => say(t.greeting), prefersReducedMotion() ? 0 : 400);

  /* ------------------------------------------------------------------------
     5. Projets : génération des cartes
     ------------------------------------------------------------------------ */
  function renderProject(project) {
    const card = el('article', 'card project');

    if (project.placeholder) {
      card.classList.add('project--empty');
      const body = el('div', 'project__body');
      body.append(el('h3', 'project__title', t.projectEmptyTitle), el('p', 'project__desc', t.projectEmptyDesc));
      card.append(body);
      return card;
    }

    if (project.image) {
      const media = el('div', 'project__media');
      const img = el('img');
      img.src = project.image;
      img.alt = project.imageAlt || `${t.projectImageAlt} ${project.title}`;
      img.loading = 'lazy';
      img.decoding = 'async';
      // Si la capture est introuvable, on retire simplement le bloc.
      img.addEventListener('error', () => media.remove());
      media.append(img);
      card.append(media);
    }

    const body = el('div', 'project__body');
    body.append(el('h3', 'project__title', project.title));
    if (project.context) body.append(el('p', 'project__context', project.context));
    body.append(el('p', 'project__desc', project.description));

    if (project.tech && project.tech.length) {
      const list = el('ul', 'badges');
      list.setAttribute('aria-label', 'Technologies');
      project.tech.forEach((name) => list.append(el('li', 'badge', name)));
      body.append(list);
    }

    const links = [];
    if (project.github) links.push([project.github, t.projectGithub]);
    if (project.demo) links.push([project.demo, t.projectDemo]);
    if (links.length) {
      const wrap = el('p', 'project__links');
      links.forEach(([href, label]) => {
        const a = el('a', 'project__link', `${label} →`);
        a.href = href;
        a.rel = 'noopener';
        a.setAttribute('aria-label', `${label} : ${project.title}`);
        wrap.append(a);
      });
      body.append(wrap);
    }

    card.append(body);
    return card;
  }

  const projectsContainer = document.querySelector('[data-projects]');
  if (projectsContainer) {
    projectsContainer.replaceChildren(...projects.map(renderProject));
  }

  /* ------------------------------------------------------------------------
     6. Navigation
     ------------------------------------------------------------------------ */
  const navToggle = document.querySelector('.nav__toggle');
  const navMenu = document.getElementById('nav-menu');

  function setMenu(open) {
    if (!navToggle || !navMenu) return;
    navToggle.setAttribute('aria-expanded', String(open));
    navToggle.querySelector('.visually-hidden').textContent = open ? t.menuClose : t.menuOpen;
    navMenu.classList.toggle('is-open', open);
  }

  if (navToggle && navMenu) {
    navToggle.addEventListener('click', () => {
      setMenu(navToggle.getAttribute('aria-expanded') !== 'true');
    });
    // Fermer le menu après un clic sur un lien…
    navMenu.addEventListener('click', (e) => {
      if (e.target.closest('a')) setMenu(false);
    });
    // …ou avec la touche Échap (le focus revient sur le bouton).
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && navToggle.getAttribute('aria-expanded') === 'true') {
        setMenu(false);
        navToggle.focus();
      }
    });
  }

  // Met en évidence le lien de la section visible à l'écran.
  const navLinks = Array.from(document.querySelectorAll('.nav__menu a[href^="#"]'));
  if ('IntersectionObserver' in window && navLinks.length) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            const active = link.getAttribute('href') === `#${entry.target.id}`;
            if (active) link.setAttribute('aria-current', 'true');
            else link.removeAttribute('aria-current');
          });
        });
      },
      // Une section est « active » quand elle traverse le milieu de l'écran.
      { rootMargin: '-45% 0px -50% 0px' }
    );
    document.querySelectorAll('main section[id]').forEach((s) => observer.observe(s));
  }

  /* ------------------------------------------------------------------------
     7. Thème clair / sombre
     Par défaut : thème du système (prefers-color-scheme).
     Le bouton force un thème et le mémorise dans localStorage.
     ------------------------------------------------------------------------ */
  const root = document.documentElement;
  const themeToggle = document.querySelector('[data-theme-toggle]');
  const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

  const currentTheme = () => root.dataset.theme || (darkQuery.matches ? 'dark' : 'light');

  function syncThemeButton() {
    if (!themeToggle) return;
    const isDark = currentTheme() === 'dark';
    // Libellé fixe « Mode sombre » ; aria-pressed indique s'il est actif.
    themeToggle.setAttribute('aria-pressed', String(isDark));
  }

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('theme', next); } catch (e) { /* navigation privée */ }
      syncThemeButton();
    });
    // Si le thème système change et qu'aucun choix n'est mémorisé, on suit.
    darkQuery.addEventListener('change', syncThemeButton);
    syncThemeButton();
  }
})();
