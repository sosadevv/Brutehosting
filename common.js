/* Shared Brutehost behaviour: icon sprite, demo store, toast, cursor, nav, reveal. */
(() => {
  const BH = (window.BH = window.BH || {});
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  BH.$ = $; BH.$$ = $$;
  BH.reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  BH.fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  BH.wait = (ms) => new Promise((r) => setTimeout(r, ms));
  BH.esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  /* ---------- Icon sprite ---------- */
  const ICONS = {
    discord: '<path fill="currentColor" stroke="none" d="M20.317 4.37a19.8 19.8 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.865-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.74 19.74 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.058a.082.082 0 0 0 .031.056 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.873-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.1 13.1 0 0 1-1.872-.892.077.077 0 0 1-.008-.128c.126-.094.252-.192.372-.291a.074.074 0 0 1 .078-.01c3.928 1.793 8.18 1.793 12.061 0a.074.074 0 0 1 .079.009c.12.099.246.198.373.292a.077.077 0 0 1-.007.128 12.3 12.3 0 0 1-1.873.891.077.077 0 0 0-.041.107c.36.698.772 1.363 1.225 1.993a.076.076 0 0 0 .084.029 19.84 19.84 0 0 0 6.002-3.03.077.077 0 0 0 .032-.055c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03ZM8.02 15.331c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.332-.956 2.418-2.157 2.418Zm7.975 0c-1.183 0-2.157-1.086-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.095 2.157 2.42 0 1.332-.946 2.418-2.157 2.418Z"/>',
    cube: '<path d="M12 2.8 20 7v10l-8 4.2L4 17V7l8-4.2Z"/><path d="M4 7l8 4.2L20 7M12 11.2V21"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"/>',
    shield: '<path d="M12 3 4.5 6v5.5c0 4.6 3.1 8.2 7.5 9.5 4.4-1.3 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m8.8 12 2.2 2.2 4.2-4.4"/>',
    bolt: '<path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12l1-8Z"/>',
    lock: '<rect x="4.5" y="10.5" width="15" height="10" rx="1"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    chat: '<path d="M20 12.5a7.5 7.5 0 0 1-11 6.6L4 20.5l1.4-4.5A7.5 7.5 0 1 1 20 12.5Z"/>',
    restore: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.6"/><path d="M4 4v4.6h4.6M12 8v4.5l3 1.8"/>',
    panel: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="M3 9h18M8 13l2 2-2 2M12.5 17h3.5"/>',
    copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="1"/><path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
    back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
    power: '<path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
    play: '<path d="M7 4.5v15l12-7.5-12-7.5Z"/>',
    stop: '<rect x="5.5" y="5.5" width="13" height="13"/>',
    refresh: '<path d="M20 11a8 8 0 0 0-14.6-4.5L4 8.5"/><path d="M4 4v4.5h4.5"/><path d="M4 13a8 8 0 0 0 14.6 4.5L20 15.5"/><path d="M20 20v-4.5h-4.5"/>',
    terminal: '<rect x="3" y="4" width="18" height="16" rx="1"/><path d="m7 9 3 3-3 3M12.5 15h4.5"/>',
    folder: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5H9l2 2.5h8.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5v-12Z"/>',
    file: '<path d="M6 3h8l4 4v14H6V3Z"/><path d="M14 3v4h4"/>',
    gauge: '<path d="M4 18a8 8 0 1 1 16 0"/><path d="m12 18 4-6"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    logout: '<path d="M15 4h4v16h-4"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
    upload: '<path d="M12 16V4m-5 5 5-5 5 5"/><path d="M4 16v4h16v-4"/>',
    eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
  };
  const sprite = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  sprite.setAttribute('aria-hidden', 'true');
  sprite.setAttribute('width', '0');
  sprite.setAttribute('height', '0');
  sprite.style.position = 'absolute';
  sprite.innerHTML = Object.entries(ICONS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('');
  document.body.prepend(sprite);
  BH.icon = (name, cls = 'ico') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-${name}"/></svg>`;

  /* ---------- Demo store (localStorage) ---------- */
  const KEY = 'brutehost.demo.v1';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (_) { return {}; } };
  const write = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (_) { /* storage blocked */ } };
  BH.store = {
    get: read,
    account: () => read().account || null,
    services: () => read().services || [],
    signIn(account) { const d = read(); d.account = account; if (account.email) d.lastEmail = account.email; write(d); },
    signOut() { const d = read(); delete d.account; write(d); },
    saveServices(list) { const d = read(); d.services = list; write(d); },
    addService(svc) { const d = read(); d.services = [...(d.services || []), svc]; write(d); return svc; },
    reset() { write({}); },
  };

  BH.SERVICE_META = {
    minecraft: { label: 'Servidor de Minecraft', short: 'Minecraft', icon: 'cube' },
    discord: { label: 'Bot de Discord', short: 'Bot de Discord', icon: 'discord' },
    web: { label: 'Página web', short: 'Página web', icon: 'globe' },
  };
  BH.PLANS = {
    minecraft: { ram: 2048, disk: 5120, extra: 'Hasta 10 jugadores' },
    discord: { ram: 512, disk: 1024, extra: 'Online 24/7' },
    web: { ram: 256, disk: 1024, extra: 'SSL incluido' },
  };
  BH.slug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24);
  BH.address = (type, name) => {
    const s = BH.slug(name) || 'mi-proyecto';
    if (type === 'minecraft') return `${s}.brutehost.net`;
    if (type === 'web') return `https://${s}.brutehost.com`;
    return `${s} (proceso del bot)`;
  };

  /* ---------- Toast ---------- */
  let toast = $('[data-toast]');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    toast.dataset.toast = '';
    document.body.appendChild(toast);
  }
  let toastT;
  BH.say = (msg) => {
    toast.innerHTML = `<span>${BH.esc(msg)}</span>`;
    toast.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toast.classList.remove('is-on'), 2400);
  };

  /* ---------- Cursor slab + magnetic buttons ---------- */
  if (BH.fine && !BH.reduce) {
    const c = document.createElement('div');
    c.className = 'cursor';
    c.setAttribute('aria-hidden', 'true');
    document.body.appendChild(c);
    window.addEventListener('pointermove', (e) => {
      c.style.setProperty('--cx', e.clientX + 'px');
      c.style.setProperty('--cy', e.clientY + 'px');
      c.classList.add('is-on');
      const hot = e.target.closest('a, button, [role="tab"], summary, label, input, select, [data-hot]');
      c.classList.toggle('is-hover', !!hot);
    }, { passive: true });
    document.addEventListener('pointerleave', () => c.classList.remove('is-on'));
    window.addEventListener('pointerdown', () => c.classList.add('is-down'));
    window.addEventListener('pointerup', () => c.classList.remove('is-down'));

    $$('[data-magnetic]').forEach((b) => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        const pull = (d, k) => Math.max(-6, Math.min(6, d * k)).toFixed(1) + 'px';
        b.style.setProperty('--mx', pull(e.clientX - r.left - r.width / 2, 0.12));
        b.style.setProperty('--my', pull(e.clientY - r.top - r.height / 2, 0.25));
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
    });
  }

  /* ---------- Theme ---------- */
  const root = document.documentElement;
  const label = (t) => (t === 'dark' ? 'Activar modo claro' : 'Activar modo oscuro');
  if (!root.dataset.theme) root.dataset.theme = 'light';
  $$('[data-theme-toggle]').forEach((b) => {
    b.setAttribute('aria-label', label(root.dataset.theme));
    b.addEventListener('click', () => {
      const t = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = t;
      try { localStorage.setItem('brutehost.theme', t); } catch (e) { /* private mode */ }
      $$('[data-theme-toggle]').forEach((x) => x.setAttribute('aria-label', label(t)));
      window.dispatchEvent(new CustomEvent('bh:theme', { detail: t }));
    });
  });

  /* ---------- Fit guard: a display word never spills out of its box ---------- */
  const fit = () => {
    $$('.display').forEach((el) => {
      el.style.fontSize = '';
      const start = parseFloat(getComputedStyle(el).fontSize);
      let size = start;
      while (el.scrollWidth > el.clientWidth + 1 && size > start * 0.6) {
        size *= 0.96;
        el.style.fontSize = size.toFixed(1) + 'px';
        if (Math.abs(parseFloat(getComputedStyle(el).fontSize) - size) > 1) { el.style.fontSize = ''; break; }
      }
    });
  };
  BH.fit = fit;
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fit);
  let fitT;
  window.addEventListener('resize', () => { clearTimeout(fitT); fitT = setTimeout(fit, 120); });

  /* ---------- Nav ---------- */
  const nav = $('[data-nav]');
  if (nav) {
    const onScroll = () => nav.classList.toggle('is-scrolled', window.scrollY > 8);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }
  const toggle = $('[data-menu-toggle]');
  const menu = $('#menu');
  if (toggle && menu) {
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      toggle.setAttribute('aria-label', open ? 'Abrir menú' : 'Cerrar menú');
      menu.hidden = open;
    });
    $$('a', menu).forEach((a) => a.addEventListener('click', () => { menu.hidden = true; toggle.setAttribute('aria-expanded', 'false'); }));
  }

  /* Signed-in state in the nav */
  const acc = BH.store.account();
  $$('[data-when-signed-in]').forEach((el) => { el.hidden = !acc; });
  $$('[data-when-signed-out]').forEach((el) => { el.hidden = !!acc; });

  /* ---------- Reveal ---------- */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }) : null;
  $$('[data-reveal]').forEach((el) => (io ? io.observe(el) : el.classList.add('is-in')));

  /* Links that are not live yet */
  $$('a[href="#"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); BH.say('Disponible muy pronto'); }));
})();
