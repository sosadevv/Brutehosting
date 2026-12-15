(() => {
  const { $, $$, reduce, fine } = window.BH;

  /* Marquee: duplicate the list so it loops without a gap */
  const track = $('[data-marquee]');
  if (track) {
    const list = $('.band__list', track);
    const copy = list.cloneNode(true);
    copy.setAttribute('aria-hidden', 'true');
    track.appendChild(copy);
  }

  /* Tab groups with arrow keys */
  const tabKeys = (group) => {
    const tabs = $$('[role="tab"]', group);
    group.addEventListener('keydown', (e) => {
      const i = tabs.indexOf(document.activeElement);
      if (i < 0) return;
      const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!d) return;
      e.preventDefault();
      const n = tabs[(i + d + tabs.length) % tabs.length];
      n.focus();
      n.click();
    });
  };
  const selectTab = (tabs, active) => tabs.forEach((t) => { const on = t === active; t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1; });

  /* Showcase picker */
  const picker = $('[data-picker]');
  if (picker) {
    const tabs = $$('[role="tab"]', picker);
    const pics = $$('[data-pic]');
    const panels = $$('[data-panel]');
    tabs.forEach((t) => t.addEventListener('click', () => {
      const key = t.dataset.show;
      selectTab(tabs, t);
      pics.forEach((p) => p.classList.toggle('is-on', p.dataset.pic === key));
      panels.forEach((p) => { p.hidden = p.dataset.panel !== key; });
    }));
    tabKeys(picker);
  }

  /* Tilt the stage */
  if (fine && !reduce) {
    $$('[data-tilt]').forEach((el) => {
      el.addEventListener('pointermove', (e) => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', (((e.clientX - r.left) / r.width - 0.5) * 7).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-((e.clientY - r.top) / r.height - 0.5) * 7).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
  }

  /* The receipt */
  const BILLS = {
    minecraft: { plan: 'Plan Free, Minecraft', cta: 'registro.html?s=minecraft', lines: ['Memoria RAM 2 GB', 'Disco 5 GB NVMe', 'Hasta 10 jugadores', 'Protección DDoS', 'Copias de seguridad', 'Panel y soporte'] },
    discord: { plan: 'Plan Free, bot de Discord', cta: 'registro.html?s=discord', lines: ['Memoria RAM 512 MB', 'Disco 1 GB NVMe', 'Online 24/7', 'Reinicio automático', 'Protección DDoS', 'Panel y soporte'] },
    web: { plan: 'Plan Free, página web', cta: 'registro.html?s=web', lines: ['Disco 1 GB NVMe', 'Subdominio brutehost.com', 'Certificado SSL', 'Dominio propio', 'Protección DDoS', 'Panel y soporte'] },
  };
  const seg = $('[data-seg]');
  if (seg) {
    const tabs = $$('[role="tab"]', seg);
    const lines = $('[data-bill-lines]');
    const plan = $('[data-bill-plan]');
    const cta = $('[data-bill-cta]');
    const total = $('.receipt__total b');
    let rolling;
    const roll = () => {
      if (reduce) return;
      clearInterval(rolling);
      let n = 0;
      rolling = setInterval(() => {
        n++;
        if (n > 9) { clearInterval(rolling); total.textContent = '$0,00'; return; }
        total.textContent = '$' + (Math.random() * 30 + 1).toFixed(2).replace('.', ',');
      }, 45);
    };
    tabs.forEach((t) => t.addEventListener('click', () => {
      const b = BILLS[t.dataset.bill];
      selectTab(tabs, t);
      plan.textContent = b.plan;
      cta.href = b.cta;
      lines.innerHTML = b.lines.map((l, i) => `<li style="--n:${i}"><span>${l}</span><b>$0,00</b></li>`).join('');
      lines.classList.remove('is-swapping');
      void lines.offsetWidth;
      lines.classList.add('is-swapping');
      roll();
    }));
    tabKeys(seg);
  }

  /* FAQ: one open at a time */
  const qas = $$('.qa');
  qas.forEach((d) => d.addEventListener('toggle', () => { if (d.open) qas.forEach((o) => { if (o !== d) o.open = false; }); }));
})();
