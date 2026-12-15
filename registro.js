(() => {
  const { $, $$, store, SERVICE_META, PLANS, slug, address, wait, reduce, say } = window.BH;
  const form = $('[data-form]');
  const steps = $$('[data-steps] li');
  const sections = $$('[data-step]');
  const signedIn = !!store.account();
  const lastStep = signedIn ? 2 : 3;
  let current = 1;

  if (signedIn) {
    $('[data-step-account]').remove();
    $('[data-steps]').style.gridTemplateColumns = 'repeat(2, minmax(0, 1fr))';
    $('[data-next-label]').textContent = 'Crear servicio';
  }

  /* Preselect from ?s= */
  const qs = new URLSearchParams(location.search).get('s');
  if (qs && SERVICE_META[qs]) form.elements.type.value = qs;

  const type = () => form.elements.type.value;
  const val = (n) => (form.elements[n] ? form.elements[n].value : '');

  /* ---------- Live preview ---------- */
  const pSlab = $('[data-preview-slab]');
  const pName = $('[data-preview-name]');
  const pAddr = $('[data-preview-address]');
  const pIcon = $('[data-preview-icon]');
  const pLines = $('[data-preview-lines]');
  const DEFAULT_NAME = { minecraft: 'survival-amigos', discord: 'mi-bot', web: 'mi-portafolio' };
  const fmt = (mb) => (mb >= 1024 ? (mb / 1024) + ' GB' : mb + ' MB');

  const detail = () => {
    const t = type();
    if (t === 'minecraft') return `${val('edition')}, ${val('software')} ${val('version')}`;
    if (t === 'discord') return val('lang');
    return val('stack') === 'PHP' ? 'PHP' : 'HTML estático';
  };

  const render = (pulse) => {
    const t = type();
    const meta = SERVICE_META[t];
    const plan = PLANS[t];
    const name = slug(val('name')) || DEFAULT_NAME[t];
    pName.textContent = name;
    pAddr.textContent = address(t, name);
    pIcon.setAttribute('href', '#i-' + meta.icon);
    const lines = [
      [meta.label, '$0'],
      [detail(), '$0'],
      ['RAM ' + fmt(plan.ram), '$0'],
      ['Disco ' + fmt(plan.disk) + ' NVMe', '$0'],
      [plan.extra, '$0'],
      ['Protección DDoS', '$0'],
    ];
    pLines.innerHTML = lines.map(([a, b]) => `<li><span>${window.BH.esc(a)}</span><b>${b}</b></li>`).join('');
    if (pulse && !reduce) { pSlab.classList.remove('is-pulse'); void pSlab.offsetWidth; pSlab.classList.add('is-pulse'); }
  };

  const syncType = () => {
    const t = type();
    $$('[data-only]').forEach((el) => { el.hidden = el.dataset.only !== t; });
    $('[data-suffix]').textContent = t === 'minecraft' ? '.brutehost.net' : t === 'web' ? '.brutehost.com' : 'bot';
    $('[data-suffix]').hidden = t === 'discord';
    $('[data-s2-title]').textContent = { minecraft: 'Tu servidor', discord: 'Tu bot', web: 'Tu web' }[t];
    $('#name').placeholder = DEFAULT_NAME[t];
    render(true);
  };

  form.addEventListener('change', (e) => {
    if (e.target.name === 'type') syncType();
    else if (e.target.name === 'lang') {
      $('#start').value = { 'Node.js': 'npm start', Python: 'python main.py', Java: 'java -jar bot.jar' }[e.target.value];
      render(true);
    } else render(false);
  });
  $('#name').addEventListener('input', () => { render(false); if ($('[data-field="name"]').classList.contains('is-invalid')) checkName(); });

  /* ---------- Validation ---------- */
  const mark = (field, ok) => {
    const el = $(`[data-field="${field}"]`);
    el.classList.toggle('is-invalid', !ok);
    el.classList.toggle('is-valid', ok && field !== 'terms');
    const input = $('input', el);
    if (input) input.setAttribute('aria-invalid', String(!ok));
    return ok;
  };
  const checkName = () => {
    const v = val('name').trim();
    return mark('name', v === '' || slug(v).length >= 3);
  };
  const RULES = {
    user: () => val('user').trim().length >= 3,
    email: () => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(val('email').trim()),
    password: () => val('password').length >= 8,
    terms: () => form.elements.terms.checked,
  };
  const checkAccount = () => Object.keys(RULES).map((k) => mark(k, RULES[k]())).every(Boolean);
  ['user', 'email', 'password'].forEach((n) => {
    const input = form.elements[n];
    input.addEventListener('blur', () => { if (input.value) mark(n, RULES[n]()); });
    input.addEventListener('input', () => { if ($(`[data-field="${n}"]`).classList.contains('is-invalid')) mark(n, RULES[n]()); });
  });
  form.elements.terms.addEventListener('change', () => { if ($('[data-field="terms"]').classList.contains('is-invalid')) mark('terms', form.elements.terms.checked); });

  /* Password strength + reveal */
  const meter = $('.meter');
  const pwHint = $('[data-pw-hint]');
  $('#password').addEventListener('input', (e) => {
    const v = e.target.value;
    let s = 0;
    if (v.length >= 8) s++;
    if (v.length >= 12) s++;
    if (/[A-Z]/.test(v) && /[a-z]/.test(v)) s++;
    if (/\d/.test(v) && /[^A-Za-z0-9]/.test(v)) s++;
    if (v.length && v.length < 8) s = 1;
    meter.dataset.level = String(v.length ? Math.max(1, s) : 0);
    pwHint.textContent = !v.length ? 'Mínimo 8 caracteres.' : ['Muy corta.', 'Débil: suma largo o símbolos.', 'Aceptable.', 'Buena.', 'Muy buena.'][Math.max(1, s)];
  });
  const revealBtn = $('[data-reveal-pw]');
  revealBtn.addEventListener('click', () => {
    const pw = $('#password');
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    revealBtn.textContent = show ? 'Ocultar' : 'Mostrar';
    revealBtn.setAttribute('aria-pressed', String(show));
  });

  /* ---------- Steps ---------- */
  const go = (n) => {
    current = n;
    sections.forEach((s) => { s.hidden = Number(s.dataset.step) !== n; });
    $$('[data-steps] li').forEach((li, i) => {
      li.classList.toggle('is-done', i + 1 < n);
      li.classList.toggle('is-current', i + 1 === n);
      if (i + 1 === n) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    const sec = $(`[data-step="${n}"]`);
    const focusEl = n === 2 ? $('#name') : $('h1', sec);
    if (focusEl) { if (focusEl.tagName === 'H1') focusEl.tabIndex = -1; focusEl.focus({ preventScroll: true }); }
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  };
  $$('[data-next]').forEach((b) => b.addEventListener('click', () => {
    if (current === 2 && !checkName()) { $('#name').focus(); return; }
    if (current === lastStep) { create(); return; }
    go(current + 1);
  }));
  $$('[data-prev]').forEach((b) => b.addEventListener('click', () => go(current - 1)));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!checkAccount()) {
      const bad = $('.field.is-invalid input');
      if (bad) bad.focus();
      return;
    }
    store.signIn({ user: val('user').trim(), email: val('email').trim().toLowerCase(), via: 'email', since: Date.now() });
    create();
  });

  $('[data-discord]').addEventListener('click', async (e) => {
    const b = e.currentTarget;
    b.disabled = true;
    b.lastChild.textContent = 'Conectando con Discord...';
    await wait(reduce ? 0 : 900);
    store.signIn({ user: 'Usuario de Discord', email: '', via: 'discord', since: Date.now() });
    create();
  });

  /* ---------- Create ---------- */
  const create = async () => {
    const t = type();
    const name = slug(val('name')) || DEFAULT_NAME[t];
    const taken = store.services().some((s) => s.name === name);
    const finalName = taken ? `${name}-${Math.floor(Math.random() * 90 + 10)}` : name;
    const svc = {
      id: 'srv_' + Math.random().toString(36).slice(2, 9),
      type: t,
      name: finalName,
      address: address(t, finalName),
      detail: detail(),
      start: val('start'),
      edition: val('edition'), software: val('software'), version: val('version'), lang: val('lang'), stack: val('stack'),
      status: 'running',
      created: Date.now(),
    };
    const build = $('[data-build]');
    const log = $('[data-build-log]');
    const bar = $('[data-build-bar]');
    build.hidden = false;
    const L = {
      minecraft: [`Reservando 2 GB de RAM para ${finalName}`, `Instalando ${svc.software} ${svc.version}`, 'Generando el mundo', 'Activando protección DDoS', `Listo: ${svc.address}`],
      discord: [`Reservando 512 MB de RAM para ${finalName}`, `Preparando entorno ${svc.lang}`, 'Creando variables de entorno', 'Activando reinicio automático', 'Listo: sube tu código desde el panel'],
      web: [`Reservando 1 GB NVMe para ${finalName}`, `Configurando servidor ${svc.stack === 'PHP' ? 'PHP' : 'estático'}`, 'Emitiendo certificado SSL', 'Publicando página de bienvenida', `Listo: ${svc.address}`],
    }[t];
    log.textContent = '';
    for (let i = 0; i < L.length; i++) {
      const line = document.createElement('span');
      if (i === L.length - 1) line.className = 'ok';
      line.textContent = (i ? '\n' : '') + '> ' + L[i];
      log.appendChild(line);
      bar.style.setProperty('--p', ((i + 1) / L.length).toFixed(2));
      await wait(reduce ? 60 : 520);
    }
    store.addService(svc);
    await wait(reduce ? 0 : 450);
    location.href = 'panel.html?s=' + svc.id + '&nuevo=1';
  };

  /* Free plan: one of each type */
  const owned = new Set(store.services().map((s) => s.type));
  if (owned.size) {
    $$('input[name="type"]').forEach((r) => {
      if (owned.has(r.value)) {
        r.disabled = true;
        const small = r.parentElement.querySelector('small');
        small.textContent = 'Ya tienes uno de estos en tu cuenta';
        r.parentElement.style.opacity = '0.55';
        r.parentElement.style.cursor = 'not-allowed';
      }
    });
    const first = $$('input[name="type"]').find((r) => !r.disabled);
    if (!first) {
      say('Ya tienes los tres servicios gratis');
      setTimeout(() => { location.href = 'panel.html'; }, 1400);
    } else if ($('input[name="type"]:checked').disabled) first.checked = true;
  }

  syncType();
})();
