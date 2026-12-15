(() => {
  const BH = window.BH;
  const { $, $$, store, SERVICE_META, PLANS, esc, say, reduce, icon, slug, address } = BH;

  const account = store.account();
  if (!account) { location.replace('ingresar.html'); return; }

  const root = $('[data-root]');
  const params = new URLSearchParams(location.search);
  const state = { view: 'service', tab: 'console', id: params.get('s'), fresh: params.get('nuevo') === '1', path: [] };
  const rt = {}; // runtime per service: cpu/ram history, logs, uptime
  let services = store.services();

  const save = () => store.saveServices(services);
  const svc = () => services.find((s) => s.id === state.id);
  const fmtMB = (mb) => (mb >= 1024 ? (mb / 1024).toFixed(mb % 1024 ? 1 : 0) + ' GB' : Math.round(mb) + ' MB');
  const now = () => new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  const STATUS = { running: ['Online', 'status--on'], starting: ['Iniciando', ''], stopping: ['Deteniendo', ''], stopped: ['Detenido', 'status--off'] };

  if (!state.id || !svc()) state.id = services[0] ? services[0].id : null;

  /* ---------- Runtime simulation ---------- */
  const R = (id) => {
    if (!rt[id]) {
      const s = services.find((x) => x.id === id);
      rt[id] = { cpu: Array(40).fill(0), ram: Array(40).fill(0), logs: [], up: s && Date.now() - s.created < 120000 ? s.created : Date.now() - Math.floor(Math.random() * 36e5 * 5), disk: 0.12 + Math.random() * 0.2 };
      if (s && s.status === 'running') boot(s, true);
    }
    return rt[id];
  };
  const log = (id, text, cls = '') => {
    const r = R(id);
    r.logs.push({ t: now(), text, cls });
    if (r.logs.length > 300) r.logs.shift();
    if (id === state.id && state.view === 'service') appendLine(r.logs[r.logs.length - 1]);
  };

  const BOOT = {
    minecraft: (s) => [[`Iniciando ${s.software || 'Paper'} ${s.version || '1.21.4'} con 2 GB de RAM`], ['Cargando propiedades del servidor'], ['Preparando el nivel "world"'], ['Preparando área de aparición: 100%'], [`Listo en ${(4 + Math.random() * 3).toFixed(1)} s. Escribe "help" para ver comandos`, 'ok']],
    discord: (s) => [[`$ ${s.start || 'npm start'}`, 'echo'], [`Entorno ${s.lang || 'Node.js'} listo`], ['Conectando con la puerta de enlace de Discord'], [`Conectado como ${s.name.replace(/-/g, '')}#0420`, 'ok'], ['Escuchando comandos de barra', 'ok']],
    web: (s) => [[`Iniciando servidor ${s.stack === 'PHP' ? 'PHP' : 'estático'}`], ['Certificado SSL válido'], [`Sirviendo ${s.address}`, 'ok']],
  };
  const CHATTER = {
    minecraft: ['Steve se unió a la partida', 'Alex: ¿alguien tiene hierro?', 'Guardando el mundo', 'Mundo guardado', 'Steve consiguió el logro [Tomar inventario]', 'Alex abandonó la partida', 'Alex se unió a la partida'],
    discord: ['Comando /ping usado en Mi Comunidad', 'Latencia de la puerta de enlace: 38 ms', 'Nuevo miembro en Mi Comunidad', 'Comando /estado usado en Mi Comunidad', 'Heartbeat confirmado'],
    web: ['GET / 200 12 ms', 'GET /style.css 200 3 ms', 'GET /favicon.ico 304', 'GET /contacto 200 9 ms', 'GET /img/portada.webp 200 21 ms'],
  };

  function boot(s, instant) {
    const lines = BOOT[s.type](s);
    if (instant) { lines.forEach(([t, c]) => log(s.id, t, c)); return Promise.resolve(); }
    return lines.reduce((p, [t, c]) => p.then(() => new Promise((res) => setTimeout(() => { log(s.id, t, c); res(); }, reduce ? 0 : 420))), Promise.resolve());
  }

  const setStatus = (s, st) => { s.status = st; save(); renderSide(); updateStatusUI(); };
  const power = async (action) => {
    const s = svc();
    if (!s) return;
    const r = R(s.id);
    const delay = (ms) => new Promise((res) => setTimeout(res, reduce ? 0 : ms));
    if (action === 'stop' || action === 'restart') {
      setStatus(s, 'stopping');
      log(s.id, s.type === 'minecraft' ? 'Deteniendo el servidor y guardando el mundo' : 'Deteniendo el proceso', 'warn');
      await delay(1100);
      setStatus(s, 'stopped');
      log(s.id, 'Servicio detenido', 'warn');
      if (action === 'stop') { say(`${s.name} detenido`); return; }
      await delay(400);
    }
    setStatus(s, 'starting');
    await boot(s);
    r.up = Date.now();
    setStatus(s, 'running');
    say(`${s.name} está online`);
  };

  /* ---------- Sidebar ---------- */
  const list = $('[data-svc-list]');
  function renderSide() {
    list.innerHTML = services.length ? services.map((s) => `
      <button class="svc" type="button" data-id="${s.id}" ${state.view === 'service' && s.id === state.id ? 'aria-current="page"' : ''}>
        ${icon(SERVICE_META[s.type].icon)}
        <span class="svc__name"><b>${esc(s.name)}</b><small>${SERVICE_META[s.type].short}</small></span>
        <span class="svc__dot" data-s="${s.status}" title="${STATUS[s.status][0]}"></span>
      </button>`).join('') : '<p class="side__label" style="margin:0">Todavía no tienes servicios.</p>';
    const all = new Set(services.map((s) => s.type)).size >= 3;
    const nb = $('[data-new]');
    nb.setAttribute('aria-disabled', String(all));
    nb.title = all ? 'Ya tienes los tres servicios gratis' : '';
    $$('.side__links [data-view]').forEach((b) => { if (state.view === b.dataset.view) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  }
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-id]');
    if (!b) return;
    go('service', b.dataset.id);
  });
  $('[data-new]').addEventListener('click', (e) => { if (e.currentTarget.getAttribute('aria-disabled') === 'true') { e.preventDefault(); say('Ya tienes los tres servicios gratis'); } });
  $$('.side__links [data-view]').forEach((b) => b.addEventListener('click', () => go(b.dataset.view)));
  $('[data-me-name]').textContent = account.user || 'Usuario';
  $('[data-me-initial]').textContent = (account.user || 'B').trim()[0].toUpperCase();
  $('[data-me-via]').textContent = account.via === 'discord' ? 'Plan Free, vía Discord' : account.via === 'demo' ? 'Plan Free, demostración' : 'Plan Free';
  $('[data-logout]').addEventListener('click', () => { store.signOut(); location.href = 'index.html'; });

  /* Mobile drawer */
  const side = $('[data-side]');
  const openBtn = $('[data-side-open]');
  const closeSide = () => { side.classList.remove('is-open'); openBtn.setAttribute('aria-expanded', 'false'); };
  openBtn.addEventListener('click', () => { side.classList.add('is-open'); openBtn.setAttribute('aria-expanded', 'true'); $('.svc, .newbtn', side).focus(); });
  $('[data-side-close]').addEventListener('click', () => { closeSide(); openBtn.focus(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && side.classList.contains('is-open')) { closeSide(); openBtn.focus(); } });

  function go(view, id) {
    state.view = view;
    if (id) { state.id = id; state.tab = 'console'; state.path = []; }
    state.fresh = false;
    closeSide();
    const url = view === 'service' && state.id ? `panel.html?s=${state.id}` : `panel.html?v=${view}`;
    history.replaceState(null, '', url);
    render();
    root.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }

  /* ---------- Views ---------- */
  function render() {
    renderSide();
    if (state.view === 'billing') return renderBilling();
    if (state.view === 'account') return renderAccount();
    if (!svc()) return renderEmpty();
    renderService();
  }

  function renderEmpty() {
    root.innerHTML = `
      <section class="empty">
        <h1 class="display empty__title">Tu panel está vacío.</h1>
        <p class="page-lead">Elige qué quieres alojar primero. Es gratis.</p>
        <nav class="empty__choices" aria-label="Crear servicio">
          ${['discord', 'minecraft', 'web'].map((t, i) => `<a href="registro.html?s=${t}" style="--i:${i}">${icon(SERVICE_META[t].icon)}<b>${SERVICE_META[t].label}</b>${icon('arrow')}</a>`).join('')}
        </nav>
      </section>`;
  }

  function renderService() {
    const s = svc();
    const meta = SERVICE_META[s.type];
    const plan = PLANS[s.type];
    R(s.id);
    root.innerHTML = `
      ${state.fresh ? `<div class="banner" role="status">${icon('check')}<p>Listo, ${esc(s.name)} está online. Ya puedes usar la consola.</p><button type="button" aria-label="Cerrar aviso" data-close-banner>${icon('x')}</button></div>` : ''}
      <header class="head">
        <div class="head__id">
          <span class="head__icon">${icon(meta.icon)}</span>
          <div class="head__text">
            <h1 class="display head__title">${esc(s.name)}</h1>
            <div class="head__meta">
              <span class="status" data-status><i></i><span></span></span>
              <span class="addr"><code>${esc(s.address)}</code><button type="button" aria-label="Copiar dirección" data-copy>${icon('copy')}</button></span>
              <span class="head__detail">${meta.label}, ${esc(s.detail || '')}</span>
            </div>
          </div>
        </div>
        <div class="power" role="group" aria-label="Encendido">
          <button class="pwr pwr--start" type="button" data-power="start">${icon('play')}<span>Iniciar</span></button>
          <button class="pwr pwr--restart" type="button" data-power="restart">${icon('refresh')}<span>Reiniciar</span></button>
          <button class="pwr pwr--stop" type="button" data-power="stop">${icon('stop')}<span>Detener</span></button>
        </div>
      </header>

      <section class="stats" aria-label="Recursos">
        <div class="stat"><p class="stat__label">CPU</p><p class="stat__value" data-v="cpu">0<small>%</small></p><canvas data-spark="cpu" aria-hidden="true"></canvas></div>
        <div class="stat"><p class="stat__label">Memoria</p><p class="stat__value" data-v="ram">0<small> de ${fmtMB(plan.ram)}</small></p><canvas data-spark="ram" aria-hidden="true"></canvas></div>
        <div class="stat"><p class="stat__label">Disco</p><p class="stat__value" data-v="disk">0<small> de ${fmtMB(plan.disk)}</small></p><div class="stat__bar"><i data-bar="disk"></i></div></div>
        <div class="stat"><p class="stat__label">Tiempo online</p><p class="stat__value" data-v="up">0</p><div class="stat__bar"><i data-bar="up"></i></div></div>
      </section>

      <div class="tabs" role="tablist" aria-label="Secciones del servicio" data-tabs>
        <button role="tab" id="tab-console" aria-controls="tp-console" data-tab="console">${icon('terminal')}<span>Consola</span></button>
        <button role="tab" id="tab-files" aria-controls="tp-files" data-tab="files">${icon('folder')}<span>Archivos</span></button>
        <button role="tab" id="tab-settings" aria-controls="tp-settings" data-tab="settings">${icon('gear')}<span>Ajustes</span></button>
      </div>

      <section class="tabpanel" id="tp-console" role="tabpanel" aria-labelledby="tab-console" data-panel="console">
        <div class="console">
          <pre class="console__log" data-log aria-live="polite" aria-label="Salida de la consola"></pre>
          <form class="console__in" data-cmd>
            <span aria-hidden="true">&gt;</span>
            <label class="visually-hidden" for="cmd">Comando</label>
            <input id="cmd" autocomplete="off" spellcheck="false" placeholder="Escribe un comando. Prueba con help">
            <button type="submit"><span>Enviar</span></button>
          </form>
        </div>
      </section>
      <section class="tabpanel" id="tp-files" role="tabpanel" aria-labelledby="tab-files" data-panel="files" hidden></section>
      <section class="tabpanel" id="tp-settings" role="tabpanel" aria-labelledby="tab-settings" data-panel="settings" hidden></section>`;

    // Console
    const logEl = $('[data-log]');
    logEl.innerHTML = '';
    R(s.id).logs.forEach((l) => appendLine(l, true));
    logEl.scrollTop = logEl.scrollHeight;

    const hist = [];
    let hi = 0;
    const cmdForm = $('[data-cmd]');
    const cmdIn = $('#cmd');
    cmdForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = cmdIn.value.trim();
      if (!v) return;
      hist.push(v); hi = hist.length;
      cmdIn.value = '';
      runCommand(s, v);
    });
    cmdIn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' && hi > 0) { hi--; cmdIn.value = hist[hi]; e.preventDefault(); }
      if (e.key === 'ArrowDown') { hi = Math.min(hist.length, hi + 1); cmdIn.value = hist[hi] || ''; e.preventDefault(); }
    });

    // Power, copy, banner
    $$('[data-power]').forEach((b) => b.addEventListener('click', () => power(b.dataset.power)));
    $('[data-copy]').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(s.address); } catch (_) { /* blocked */ }
      say('Copiado: ' + s.address);
    });
    const cb = $('[data-close-banner]');
    if (cb) cb.addEventListener('click', () => { cb.parentElement.remove(); state.fresh = false; });

    // Tabs
    const tabs = $$('[data-tab]');
    const pick = (name, focus) => {
      state.tab = name;
      tabs.forEach((t) => { const on = t.dataset.tab === name; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; if (on && focus) t.focus(); });
      $$('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== name; });
      if (name === 'files') renderFiles();
      if (name === 'settings') renderSettings();
    };
    tabs.forEach((t) => t.addEventListener('click', () => pick(t.dataset.tab)));
    $('[data-tabs]').addEventListener('keydown', (e) => {
      const i = tabs.findIndex((t) => t.dataset.tab === state.tab);
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      pick(tabs[(i + d + tabs.length) % tabs.length].dataset.tab, true);
    });
    pick(state.tab);
    updateStatusUI();
    tick(true);
  }

  function appendLine(l, bulk) {
    const logEl = $('[data-log]');
    if (!logEl) return;
    const atBottom = logEl.scrollHeight - logEl.scrollTop - logEl.clientHeight < 40;
    const span = document.createElement('span');
    span.className = 'line' + (bulk ? '' : '');
    span.innerHTML = `<span class="t">[${l.t}]</span> <span class="${l.cls}">${esc(l.text)}</span>`;
    if (bulk) span.style.animation = 'none';
    logEl.appendChild(span);
    while (logEl.childNodes.length > 300) logEl.removeChild(logEl.firstChild);
    if (atBottom || bulk) logEl.scrollTop = logEl.scrollHeight;
  }

  function updateStatusUI() {
    const s = svc();
    if (!s || state.view !== 'service') return;
    const chip = $('[data-status]');
    if (!chip) return;
    const [label, cls] = STATUS[s.status];
    chip.className = 'status ' + cls;
    $('span', chip).textContent = label;
    const busy = s.status === 'starting' || s.status === 'stopping';
    $('[data-power="start"]').disabled = busy || s.status === 'running';
    $('[data-power="restart"]').disabled = busy || s.status !== 'running';
    $('[data-power="stop"]').disabled = busy || s.status === 'stopped';
    const cmdIn = $('#cmd');
    const off = s.status !== 'running';
    cmdIn.disabled = off;
    $('[data-cmd] button').disabled = off;
    cmdIn.placeholder = off ? 'Inicia el servicio para usar la consola' : 'Escribe un comando. Prueba con help';
  }

  /* ---------- Commands ---------- */
  const HELP = {
    minecraft: 'help, list, say <mensaje>, time set day, weather clear, status, clear, stop',
    discord: 'help, ping, status, clear, restart, stop',
    web: 'help, ls, deploy, status, clear, stop',
  };
  function runCommand(s, raw) {
    const [cmd, ...rest] = raw.split(/\s+/);
    const arg = rest.join(' ');
    const c = cmd.toLowerCase().replace(/^\//, '');
    log(s.id, '> ' + raw, 'echo');
    const r = R(s.id);
    const out = (t, cls) => log(s.id, t, cls);
    if (c === 'help') return out('Comandos: ' + HELP[s.type]);
    if (c === 'clear') { r.logs = []; $('[data-log]').innerHTML = ''; return; }
    if (c === 'status') return out(`CPU ${Math.round(r.cpu[r.cpu.length - 1])}%, RAM ${fmtMB(r.ram[r.ram.length - 1] * PLANS[s.type].ram / 100)} de ${fmtMB(PLANS[s.type].ram)}`, 'ok');
    if (c === 'stop') return power('stop');
    if (c === 'restart') return power('restart');
    if (s.type === 'minecraft') {
      if (c === 'list') return out('Hay 2 de 10 jugadores conectados: Steve, Alex');
      if (c === 'say') return arg ? out(`[Servidor] ${arg}`) : out('Uso: say <mensaje>', 'warn');
      if (c === 'time') return out('Hora cambiada a día', 'ok');
      if (c === 'weather') return out('Clima cambiado a despejado', 'ok');
    }
    if (s.type === 'discord' && c === 'ping') return out(`Pong. Latencia ${30 + Math.floor(Math.random() * 20)} ms`, 'ok');
    if (s.type === 'web') {
      if (c === 'ls') return out('index.html  style.css  img/  contacto.html');
      if (c === 'deploy') {
        out('Subiendo archivos...');
        setTimeout(() => out('4 archivos actualizados'), reduce ? 0 : 500);
        setTimeout(() => out(`Publicado en ${s.address}`, 'ok'), reduce ? 0 : 1000);
        return;
      }
    }
    out(`Comando desconocido: ${cmd}. Escribe help para ver la lista.`, 'err');
  }

  /* ---------- Files ---------- */
  const TREE = {
    minecraft: (s) => ({
      world: { level: 'dir', items: { 'level.dat': '6.4 KB', region: { items: { 'r.0.0.mca': '4.1 MB', 'r.0.-1.mca': '3.7 MB' } }, playerdata: { items: {} } } },
      [s.software === 'Forge' || s.software === 'Fabric' ? 'mods' : 'plugins']: { items: s.software === 'Vanilla' ? {} : { 'LuckPerms.jar': '2.3 MB', 'EssentialsX.jar': '1.1 MB' } },
      logs: { items: { 'latest.log': '48 KB' } },
      'server.properties': '1.4 KB', 'eula.txt': '0.2 KB', [`${(s.software || 'paper').toLowerCase()}.jar`]: '48.2 MB',
    }),
    discord: (s) => s.lang === 'Python'
      ? { 'main.py': '3.2 KB', cogs: { items: { 'musica.py': '5.8 KB', 'moderacion.py': '4.1 KB' } }, 'requirements.txt': '0.1 KB', '.env': '0.1 KB' }
      : s.lang === 'Java'
        ? { 'bot.jar': '12.6 MB', config: { items: { 'config.yml': '0.8 KB' } }, '.env': '0.1 KB' }
        : { src: { items: { 'index.js': '2.9 KB', commands: { items: { 'ping.js': '0.6 KB', 'estado.js': '1.1 KB' } } } }, node_modules: { items: {} }, 'package.json': '0.7 KB', '.env': '0.1 KB' },
    web: (s) => ({ public: { items: { [s.stack === 'PHP' ? 'index.php' : 'index.html']: '4.2 KB', 'style.css': '6.8 KB', img: { items: { 'portada.webp': '182 KB', 'logo.svg': '2.1 KB' } }, 'contacto.html': '3.1 KB' } }, '.htaccess': '0.3 KB' }),
  };
  function renderFiles() {
    const s = svc();
    const panel = $('[data-panel="files"]');
    let node = { items: TREE[s.type](s) };
    state.path.forEach((p) => { node = node.items[p]; });
    const entries = Object.entries(node.items).sort(([a, av], [b, bv]) => (typeof av === 'object') === (typeof bv === 'object') ? a.localeCompare(b) : typeof av === 'object' ? -1 : 1);
    const crumbs = ['/', ...state.path];
    panel.innerHTML = `
      <div class="files__bar">
        <p class="crumbs">${crumbs.map((c, i) => i === crumbs.length - 1 ? esc(c === '/' ? '/home/' + s.name : c) : `<button type="button" data-crumb="${i}">${esc(c === '/' ? '/home/' + s.name : c)}</button>`).join(' / ')}</p>
        <button class="btn btn--ink btn--sm" type="button" data-upload><span>Subir archivo</span>${icon('upload', '')}</button>
      </div>
      <table class="table">
        <thead><tr><th scope="col">Nombre</th><th scope="col" class="num">Tamaño</th><th scope="col" class="num hide-sm">Modificado</th></tr></thead>
        <tbody>
          ${entries.length ? entries.map(([name, v]) => {
            const dir = typeof v === 'object';
            return `<tr><td><button class="file" type="button" data-entry="${esc(name)}" data-dir="${dir}">${icon(dir ? 'folder' : 'file')}<span>${esc(name)}${dir ? '/' : ''}</span></button></td><td class="num">${dir ? '' : v}</td><td class="num hide-sm">hoy</td></tr>`;
          }).join('') : '<tr><td colspan="3">Esta carpeta está vacía.</td></tr>'}
        </tbody>
      </table>`;
    $$('[data-crumb]', panel).forEach((b) => b.addEventListener('click', () => { state.path = state.path.slice(0, Number(b.dataset.crumb)); renderFiles(); }));
    $$('[data-entry]', panel).forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.dir === 'true') { state.path.push(b.dataset.entry); renderFiles(); $('.file', panel) && $('.file', panel).focus(); }
      else say(b.dataset.entry === '.env' ? 'Las variables privadas no se muestran' : 'El editor de archivos llega pronto');
    }));
    $('[data-upload]', panel).addEventListener('click', () => say('Subir archivos llega pronto'));
  }

  /* ---------- Settings ---------- */
  function renderSettings() {
    const s = svc();
    const panel = $('[data-panel="settings"]');
    const specific = s.type === 'minecraft'
      ? `<div class="field"><label for="set-version">Versión de Minecraft</label><div class="input-wrap select-wrap"><select id="set-version">${['1.21.4', '1.20.6', '1.19.4', '1.16.5', '1.12.2', '1.8.9'].map((v) => `<option ${v === s.version ? 'selected' : ''}>${v}</option>`).join('')}</select></div><p class="field__hint">Se aplica en el próximo reinicio.</p></div>`
      : s.type === 'discord'
        ? `<div class="field"><label for="set-start">Comando de inicio</label><div class="input-wrap"><input id="set-start" value="${esc(s.start || 'npm start')}" spellcheck="false" style="font-family: var(--font-mono)"></div></div>`
        : `<div class="field"><label for="set-stack">Tipo de sitio</label><div class="input-wrap select-wrap"><select id="set-stack"><option value="Estático" ${s.stack !== 'PHP' ? 'selected' : ''}>HTML estático</option><option value="PHP" ${s.stack === 'PHP' ? 'selected' : ''}>PHP</option></select></div></div>`;
    panel.innerHTML = `
      <div class="settings">
        <form class="card" data-set-form novalidate>
          <h3>General</h3>
          <div class="field" data-field="set-name">
            <label for="set-name">Nombre</label>
            <div class="input-wrap"><input id="set-name" value="${esc(s.name)}" maxlength="24" spellcheck="false" aria-describedby="set-name-error"></div>
            <p class="field__error" id="set-name-error">Usa entre 3 y 24 letras, números o guiones.</p>
          </div>
          ${specific}
          <div class="row-actions"><button class="btn btn--primary" type="submit"><span>Guardar cambios</span></button></div>
        </form>
        <section class="card card--danger">
          <h3>Eliminar servicio</h3>
          <p>Borra ${esc(s.name)} y todos sus archivos. Podrás crear otro gratis después.</p>
          <div class="row-actions"><button class="btn btn--danger" type="button" data-delete><span>Eliminar ${esc(s.name)}</span></button></div>
        </section>
      </div>`;
    $('[data-set-form]', panel).addEventListener('submit', (e) => {
      e.preventDefault();
      const raw = $('#set-name').value.trim();
      const ok = slug(raw).length >= 3;
      $('[data-field="set-name"]').classList.toggle('is-invalid', !ok);
      $('#set-name').setAttribute('aria-invalid', String(!ok));
      if (!ok) { $('#set-name').focus(); return; }
      s.name = slug(raw);
      s.address = address(s.type, s.name);
      if (s.type === 'minecraft') { s.version = $('#set-version').value; s.detail = `${s.edition || 'Java'}, ${s.software || 'Paper'} ${s.version}`; }
      if (s.type === 'discord') s.start = $('#set-start').value;
      if (s.type === 'web') { s.stack = $('#set-stack').value; s.detail = s.stack === 'PHP' ? 'PHP' : 'HTML estático'; }
      save();
      say('Cambios guardados');
      renderService();
    });
    $('[data-delete]', panel).addEventListener('click', () => openDelete(s));
  }

  /* ---------- Delete dialog ---------- */
  const dlg = $('[data-delete-dialog]');
  const delIn = $('#del-confirm');
  const delOk = $('[data-del-ok]');
  let pending = null;
  function openDelete(s) {
    pending = s;
    $('[data-del-name]').textContent = s.name;
    delIn.value = '';
    delOk.disabled = true;
    if (dlg.showModal) dlg.showModal(); else if (confirm(`¿Eliminar ${s.name}?`)) finishDelete();
    delIn.focus();
  }
  delIn.addEventListener('input', () => { delOk.disabled = delIn.value.trim() !== (pending && pending.name); });
  dlg.addEventListener('close', () => { if (dlg.returnValue === 'ok' && pending && delIn.value.trim() === pending.name) finishDelete(); pending = null; });
  function finishDelete() {
    const name = pending.name;
    services = services.filter((x) => x.id !== pending.id);
    delete rt[pending.id];
    save();
    state.id = services[0] ? services[0].id : null;
    state.tab = 'console';
    say(`${name} eliminado`);
    go('service', state.id);
  }

  /* ---------- Billing + account ---------- */
  function renderBilling() {
    root.innerHTML = `
      <section class="stack-gap">
        <div><h1 class="display page-title">Facturación</h1><p class="page-lead">El plan gratis no genera cobros. Esto es lo que pagas este mes.</p></div>
        <table class="table">
          <thead><tr><th scope="col">Servicio</th><th scope="col" class="hide-sm">Plan</th><th scope="col" class="num">Este mes</th></tr></thead>
          <tbody>${services.length ? services.map((s) => `<tr><td>${esc(s.name)}</td><td class="hide-sm">Free, ${SERVICE_META[s.type].short}</td><td class="num">$0,00</td></tr>`).join('') : '<tr><td colspan="3">Todavía no tienes servicios.</td></tr>'}</tbody>
        </table>
        <p class="bill-total"><span>Total</span><b>$0,00</b></p>
        <p class="page-lead">No tienes facturas pendientes ni métodos de pago guardados.</p>
      </section>`;
  }
  function renderAccount() {
    root.innerHTML = `
      <section class="stack-gap">
        <div><h1 class="display page-title">Mi cuenta</h1><p class="page-lead">Plan Free con ${services.length} de 3 servicios en uso.</p></div>
        <div class="settings">
          <div class="card">
            <h3>Perfil</h3>
            <table class="table"><tbody>
              <tr><td>Usuario</td><td>${esc(account.user || '')}</td></tr>
              <tr><td>Email</td><td>${esc(account.email || 'Conectado con Discord')}</td></tr>
              <tr><td>Acceso</td><td>${account.via === 'discord' ? 'Discord' : account.via === 'demo' ? 'Demostración' : 'Email y contraseña'}</td></tr>
            </tbody></table>
          </div>
          <div class="card">
            <h3>Sesión</h3>
            <p>Esta es una versión de demostración: todo se guarda en este navegador.</p>
            <div class="row-actions">
              <button class="btn btn--ink" type="button" data-out><span>Cerrar sesión</span></button>
              <button class="btn btn--line" type="button" data-reset><span>Borrar datos de demostración</span></button>
            </div>
          </div>
        </div>
      </section>`;
    $('[data-out]').addEventListener('click', () => { store.signOut(); location.href = 'index.html'; });
    $('[data-reset]').addEventListener('click', () => { store.reset(); location.href = 'index.html'; });
  }

  /* ---------- Tick: resources and chatter ---------- */
  const C = {};
  const readColors = () => {
    const css = getComputedStyle(document.documentElement);
    C.line = css.getPropertyValue('--color-accent').trim();
    C.fill = css.getPropertyValue('--color-accent-soft').trim();
    C.off = css.getPropertyValue('--color-rule').trim();
  };
  readColors();
  window.addEventListener('bh:theme', readColors);
  function spark(canvas, data, on) {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w) return;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const step = w / (data.length - 1);
    ctx.beginPath();
    data.forEach((v, i) => { const x = i * step, y = h - 2 - (v / 100) * (h - 4); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = on ? C.fill : 'transparent';
    ctx.fill();
    ctx.beginPath();
    data.forEach((v, i) => { const x = i * step, y = h - 2 - (v / 100) * (h - 4); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = on ? C.line : C.off;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  const BASE = { minecraft: [38, 55], discord: [6, 42], web: [3, 22] };
  let chatterIn = 4;
  function tick(drawOnly) {
    if (!drawOnly) {
      services.forEach((s) => {
        const r = R(s.id);
        const [bc, br] = BASE[s.type];
        const on = s.status === 'running';
        const lastR = r.ram[r.ram.length - 1] || br;
        r.cpu.push(on ? Math.max(1, Math.min(96, bc + (Math.random() - 0.45) * bc * 0.9)) : 0);
        r.ram.push(on ? Math.max(5, Math.min(92, lastR + (Math.random() - 0.5) * 4)) : 0);
        r.cpu.shift(); r.ram.shift();
      });
      const s = svc();
      if (s && s.status === 'running' && --chatterIn <= 0) {
        const pool = CHATTER[s.type];
        log(s.id, pool[Math.floor(Math.random() * pool.length)]);
        chatterIn = 3 + Math.floor(Math.random() * 5);
      }
    }
    const s = svc();
    if (!s || state.view !== 'service' || !$('[data-v="cpu"]')) return;
    const r = R(s.id);
    const on = s.status === 'running';
    const plan = PLANS[s.type];
    const cpu = Math.round(r.cpu[r.cpu.length - 1]);
    const ramMB = r.ram[r.ram.length - 1] * plan.ram / 100;
    $('[data-v="cpu"]').innerHTML = `${cpu}<small>%</small>`;
    $('[data-v="ram"]').innerHTML = `${fmtMB(ramMB)}<small> de ${fmtMB(plan.ram)}</small>`;
    $('[data-v="disk"]').innerHTML = `${fmtMB(r.disk * plan.disk)}<small> de ${fmtMB(plan.disk)}</small>`;
    $('[data-bar="disk"]').style.setProperty('--v', r.disk.toFixed(3));
    const upS = on ? Math.floor((Date.now() - r.up) / 1000) : 0;
    const hh = Math.floor(upS / 3600), mm = Math.floor((upS % 3600) / 60), ss = upS % 60;
    $('[data-v="up"]').textContent = on ? (hh ? `${hh} h ${mm} min` : `${mm} min ${ss} s`) : 'Detenido';
    $('[data-bar="up"]').style.setProperty('--v', on ? Math.min(1, upS / 86400).toFixed(3) : 0);
    spark($('[data-spark="cpu"]'), r.cpu, on);
    spark($('[data-spark="ram"]'), r.ram, on);
  }
  setInterval(() => { if (!document.hidden) tick(false); }, 1000);
  window.addEventListener('resize', () => tick(true));

  /* Start */
  const v = params.get('v');
  if (v === 'billing' || v === 'account') state.view = v;
  services.forEach((s) => { if (s.status === 'starting') s.status = 'running'; if (s.status === 'stopping') s.status = 'stopped'; R(s.id); });
  save();
  // Warm the graphs so they are not flat on load
  for (let i = 0; i < 40; i++) tick(false);
  render();
})();
