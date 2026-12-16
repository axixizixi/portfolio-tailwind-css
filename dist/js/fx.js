/* Efek interaktif: orbit logo, perbesar gambar, simulator API, kolam logo, bug. */
(() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));
  const centre = (el) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };

  /* ---------- Satu loop untuk semua animasi ---------- */
  const tickers = [];
  let scrollV = 0;
  let lastY = scrollY;
  let lastT = performance.now();
  const onScreen = (el) => {
    const state = { on: false };
    new IntersectionObserver(([e]) => { state.on = e.isIntersecting; }).observe(el);
    return state;
  };
  const loop = (t) => {
    const dt = clamp((t - lastT) / 1000, 0.001, 0.033);
    lastT = t;
    scrollV += ((scrollY - lastY) / dt - scrollV) * 0.2;
    lastY = scrollY;
    tickers.forEach((fn) => fn(dt));
    requestAnimationFrame(loop);
  };

  /* ---------- Keterangan kecil yang menempel di elemennya ---------- */
  const tipEl = $('#fx-tip');
  let tipFor = null;
  let tipTimer;
  const placeTip = () => {
    if (!tipFor) return;
    const r = tipFor.getBoundingClientRect();
    const x = clamp(r.left + r.width / 2 - tipEl.offsetWidth / 2, 12, innerWidth - tipEl.offsetWidth - 12);
    const above = r.top - tipEl.offsetHeight - 10;
    tipEl.style.transform = `translate(${x}px, ${above < 72 ? r.bottom + 10 : above}px)`;
  };
  const hideTip = () => {
    tipEl.classList.remove('on');
    tipFor = null;
  };
  const tip = (el, title, text, ms) => {
    clearTimeout(tipTimer);
    tipFor = el;
    tipEl.replaceChildren(Object.assign(document.createElement('b'), { textContent: title }), text);
    placeTip();
    tipEl.classList.add('on');
    if (ms) tipTimer = setTimeout(hideTip, ms);
  };
  tickers.push(placeTip);

  /* ---------- Logo ---------- */
  const DARK_GLYPH = ['javascript', 'react'];
  const logos = window.TECH_LOGOS || [];
  const logoButton = (l) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'logo';
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${l.d}"/></svg>`;
    b.setAttribute('aria-label', l.name);
    b.style.setProperty('--logo', l.color);
    b.style.setProperty('--glyph', DARK_GLYPH.includes(l.id) ? '#1c1616' : '#fff');
    b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && tip(b, l.name, l.use));
    b.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && hideTip());
    b.addEventListener('focus', () => b.matches(':focus-visible') && tip(b, l.name, l.use, 3000));
    b.addEventListener('click', () => tip(b, l.name, l.use, 3000));
    return b;
  };

  /* ---------- Hero: logo mengorbit foto ---------- */
  {
    const stage = $('#fx-orbit');
    const home = $('#home');
    const seen = onScreen(home);
    const ring = (z) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('aria-hidden', 'true');
      svg.style.cssText = `position:absolute;left:50%;top:62%;width:1px;height:1px;overflow:visible;pointer-events:none;z-index:${z}`;
      svg.innerHTML = '<path fill="none" stroke="#cfc6c3" stroke-width="1"/>';
      stage.append(svg);
      return svg.firstChild;
    };
    const back = ring(4);
    const front = ring(19);
    const sats = logos.slice(0, 9).map((l, i, all) => {
      const el = logoButton(l);
      const sat = { el, a: (i / all.length) * Math.PI * 2, kick: 0 };
      el.addEventListener('click', () => { sat.kick = 1; });
      stage.append(el);
      return sat;
    });
    let blast = 0;
    let spin = 0.3;
    let tilt = 0;
    let aim = 0;
    home.addEventListener('pointermove', (e) => { aim = e.clientX / innerWidth - 0.5; });
    $('img', stage).addEventListener('click', () => { if (!calm) blast = 1; });
    const place = (dt) => {
      const p = clamp(scrollY / home.offsetHeight, 0, 1);
      const base = Math.min(stage.offsetWidth / 2 - 30, 290);
      blast = Math.max(0, blast - dt * 0.5);
      tilt += (aim - tilt) * Math.min(1, dt * 4);
      const push = Math.sin(blast * Math.PI) * 0.9;
      const hover = tipFor && stage.contains(tipFor);
      const want = (hover ? 0 : 0.3) + blast * 4 + clamp(Math.abs(scrollV) / 900, 0, 2.5);
      spin += (want - spin) * Math.min(1, dt * 6);
      const rx = base * (1 + p * 1.1 + push);
      const ry = 78 + p * 230 + push * 170;
      const lean = 34 + tilt * 110;
      const at = (a) => [Math.cos(a) * rx, Math.sin(a) * ry + Math.cos(a) * lean];
      const arc = (from) => Array.from({ length: 41 }, (_, i) => at(from + (i / 40) * Math.PI))
        .map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
      front.setAttribute('d', arc(0));
      back.setAttribute('d', arc(Math.PI));
      sats.forEach((s) => {
        s.a += spin * dt;
        s.kick = Math.max(0, s.kick - dt * 1.3);
        const jump = Math.sin(s.kick * Math.PI);
        const depth = Math.sin(s.a);
        const [x, y] = at(s.a);
        s.el.style.transform = `translate(${x}px, ${y - jump * 80}px) rotate(${s.kick * 360}deg) scale(${0.84 + depth * 0.2 + jump * 0.35})`;
        s.el.style.zIndex = depth > 0 ? 20 : 5;
      });
    };
    place(0);
    if (calm) addEventListener('resize', () => place(0));
    else tickers.push((dt) => seen.on && place(dt));
  }

  /* ---------- Klik gambar project untuk memperbesar ---------- */
  {
    const box = $('#fx-zoom');
    const big = $('img', box);
    let from = null;
    const morph = (change) => {
      if (calm || !document.startViewTransition) return change();
      document.startViewTransition(change);
    };
    $$('[data-zoom]').forEach((b) => b.addEventListener('click', async () => {
      from = $('img', b);
      big.src = from.currentSrc || from.src;
      big.alt = from.alt;
      await big.decode().catch(() => {});
      from.style.viewTransitionName = 'zoom';
      morph(() => {
        from.style.viewTransitionName = '';
        big.style.viewTransitionName = 'zoom';
        box.showModal();
      });
    }));
    const shut = () => morph(() => {
      big.style.viewTransitionName = '';
      from.style.viewTransitionName = 'zoom';
      box.close();
      setTimeout(() => { from.style.viewTransitionName = ''; }, 500);
    });
    box.addEventListener('click', shut);
    box.addEventListener('cancel', (e) => { e.preventDefault(); shut(); });
  }

  /* ---------- SABANA: langkah berjalan ---------- */
  {
    const steps = $$('#fx-steps li');
    const seen = onScreen($('#fx-steps'));
    let now = 0;
    const show = () => steps.forEach((s, i) => s.classList.toggle('now', i === now));
    show();
    if (!calm) setInterval(() => { if (seen.on) { now = (now + 1) % steps.length; show(); } }, 1500);
  }

  /* ---------- Simulator API ---------- */
  {
    const api = $('#api');
    const app = $('#fx-app');
    const nodes = $$('.node', api);
    const packet = $('#fx-packet');
    const status = $('#fx-status');
    const body = $('#fx-body');
    const hire = $('#fx-hire');
    const said = $('#fx-said');
    const ROUTES = {
      profile: {
        hops: 3, code: '200 OK',
        json: { nama: 'Bhanu Azizi', peran: ['Software Quality Assurance', 'Software Engineer'], ipk: 3.9, lokasi: 'Bekasi', sekarang: 'QA Intern di PT Jababeka Infrastruktur' }
      },
      projects: {
        hops: 3, code: '200 OK',
        json: { total: 6, data: ['RFID Door Lock', 'SABANA', 'Antidot', 'Undian Digital MA', 'Website Pulokalapa', 'Space Shooter'] }
      },
      hire: {
        hops: 3, code: '201 Created',
        json: { pesan: 'Terima kasih. Lanjutkan lewat email.', kontak: 'bhanuazizi0407@gmail.com' }
      },
      admin: {
        hops: 2, fail: true, code: '403 Forbidden',
        json: { error: 'Ditolak di Auth', role: 'pengunjung', butuh: 'admin' }
      },
      drop: {
        hops: 3, fail: true, code: '500 Internal Server Error',
        json: { error: 'Query DELETE tanpa WHERE', tindakan: 'rollback', data_hilang: 0 }
      }
    };
    // Isi section jatuh ke lantai, lalu rollback ke posisi semula.
    const collapse = () => {
      if (calm) return;
      const floor = Math.min(innerHeight, api.getBoundingClientRect().bottom);
      app.style.overflow = 'visible';
      [...$$('h2, .wrap > p, .ep, .node', api), $('#fx-term')].forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) return;
        const fall = `translate(${rand(-70, 70)}px, ${Math.max(0, floor - r.bottom - rand(10, 50))}px) rotate(${rand(-28, 28)}deg)`;
        el.animate([
          { transform: 'none', easing: 'cubic-bezier(.6,0,1,.6)' },
          { transform: fall, offset: 0.35 },
          { transform: fall, offset: 0.62, easing: 'cubic-bezier(.2,.9,.2,1)' },
          { transform: 'none' }
        ], { duration: rand(2000, 2500) });
      });
      setTimeout(() => { app.style.overflow = ''; }, 2600);
    };
    const spot = (i) => nodes[i].offsetLeft + nodes[i].offsetWidth / 2;
    const hop = (from, to) => packet.animate([
      { transform: `translateX(${spot(from)}px)` },
      { transform: `translateX(${spot(to)}px)` }
    ], { duration: calm ? 0 : 320, easing: 'cubic-bezier(.5,0,.3,1)', fill: 'forwards' }).finished;
    const pretty = (line) => {
      const m = line.match(/^(\s*"[^"]+":)(.*)$/);
      if (!m) return [line];
      return [Object.assign(document.createElement('i'), { textContent: m[1] }), m[2]];
    };
    let turn = 0;
    const send = async (key, button) => {
      const mine = ++turn;
      const r = ROUTES[key];
      $$('.ep', api).forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
      nodes.forEach((n) => n.classList.remove('hit', 'bad'));
      packet.className = '';
      packet.style.opacity = 1;
      status.className = '';
      status.textContent = 'Mengirim…';
      body.replaceChildren();
      said.textContent = '';
      hire.hidden = true;
      nodes[0].classList.add('hit');
      for (let i = 1; i <= r.hops; i++) {
        await hop(i - 1, i);
        if (mine !== turn) return;
        const broke = r.fail && i === r.hops;
        nodes[i].classList.add(broke ? 'bad' : 'hit');
        if (!broke) continue;
        packet.classList.add('bad');
        if (key === 'drop') {
          collapse();
          await wait(2300);
          if (mine !== turn) return;
        }
      }
      for (let i = r.hops; i > 0; i--) {
        await hop(i, i - 1);
        if (mine !== turn) return;
      }
      packet.style.opacity = 0;
      status.textContent = r.code;
      status.className = r.fail ? 'err' : 'ok';
      const lines = JSON.stringify(r.json, null, 2).split('\n');
      for (const line of lines) {
        body.append(...pretty(line), '\n');
        await wait(45);
        if (mine !== turn) return;
      }
      said.textContent = `${r.code}. ${lines.join(' ')}`;
      hire.hidden = key !== 'hire';
    };
    $$('.ep', api).forEach((b) => b.addEventListener('click', () => send(b.dataset.route, b)));
    new IntersectionObserver(([e], ob) => {
      if (!e.isIntersecting) return;
      ob.disconnect();
      if (!turn) send('profile', $('.ep', api));
    }, { threshold: 0.8 }).observe($('#fx-flow'));
  }

  /* ---------- Kolam logo ---------- */
  {
    const pit = $('#fx-pit');
    const flip = $('#fx-flip');
    const seen = onScreen(pit);
    let g = 1700;
    let R = 34;
    const balls = logos.map((l, i) => {
      const el = logoButton(l);
      const b = { el, x: 0, y: 0, vx: rand(-120, 120), vy: 0, a: 0, held: false };
      b.reset = () => {
        b.x = R + ((i + 0.5) / logos.length) * (pit.clientWidth - 2 * R);
        b.y = -R - rand(0, 520);
      };
      let sx, sy, px, py, pt;
      let moved = 0;
      el.addEventListener('pointerdown', (e) => {
        if (calm) return;
        el.setPointerCapture(e.pointerId);
        b.held = true;
        moved = b.vx = b.vy = 0;
        sx = e.clientX - b.x;
        sy = e.clientY - b.y;
        px = e.clientX;
        py = e.clientY;
        pt = e.timeStamp;
      });
      el.addEventListener('pointermove', (e) => {
        if (!b.held) return;
        const dt = Math.max(0.008, (e.timeStamp - pt) / 1000);
        moved += Math.hypot(e.clientX - px, e.clientY - py);
        b.vx = b.vx * 0.5 + ((e.clientX - px) / dt) * 0.5;
        b.vy = b.vy * 0.5 + ((e.clientY - py) / dt) * 0.5;
        px = e.clientX;
        py = e.clientY;
        pt = e.timeStamp;
        b.x = clamp(e.clientX - sx, R, pit.clientWidth - R);
        b.y = clamp(e.clientY - sy, R, pit.clientHeight - R);
      });
      const drop = () => {
        b.held = false;
        b.vx = clamp(b.vx, -1800, 1800);
        b.vy = clamp(b.vy, -1800, 1800);
      };
      el.addEventListener('pointerup', drop);
      el.addEventListener('pointercancel', drop);
      el.addEventListener('click', (e) => {
        if (e.detail && moved > 8) return;
        balls.forEach((o) => {
          if (o === b) return;
          const dx = o.x - b.x;
          const dy = o.y - b.y;
          const d = Math.hypot(dx, dy) || 1;
          const f = 100000 / Math.max(d, 70);
          o.vx += (dx / d) * f;
          o.vy += (dy / d) * f - Math.sign(g) * 260;
        });
        b.vy = -Math.sign(g) * 900;
      });
      pit.append(el);
      return b;
    });
    const size = () => {
      R = pit.clientWidth < 560 ? 30 : pit.clientWidth < 900 ? 42 : 56;
      pit.style.setProperty('--d', `${R * 2}px`);
    };
    size();
    addEventListener('resize', size);

    if (calm) flip.hidden = true;
    else {
      const draw = () => balls.forEach((b) => {
        b.el.style.transform = `translate(${b.x - R}px, ${b.y - R}px) rotate(${b.a}rad)`;
      });
      balls.forEach((b) => b.reset());
      draw();
      const step = (dt) => {
        const W = pit.clientWidth;
        const H = pit.clientHeight;
        balls.forEach((b) => {
          if (b.held) return;
          b.vy += g * dt;
          b.vx *= 0.998;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) * 0.65; }
          if (b.x > W - R) { b.x = W - R; b.vx = -Math.abs(b.vx) * 0.65; }
          if (b.y > H - R) { b.y = H - R; b.vy = -Math.abs(b.vy) * 0.5; b.vx *= 0.97; }
          if (b.y < R && (g < 0 || b.vy < 0)) { b.y = R; b.vy = Math.abs(b.vy) * 0.5; b.vx *= 0.97; }
          b.a += (b.vx / R) * dt;
        });
        // Beberapa putaran supaya tumpukan benar-benar terpisah, bukan saling tembus.
        for (let pass = 0; pass < 5; pass++) {
          for (let i = 0; i < balls.length; i++) {
            for (let j = i + 1; j < balls.length; j++) {
              const a = balls[i];
              const b = balls[j];
              const dx = b.x - a.x || 0.01;
              let dy = b.y - a.y;
              if (Math.hypot(dx, dy) >= 2 * R) continue;
              // Sejajar persis: dorong salah satu ke atas supaya bisa menumpuk.
              if (Math.abs(dy) < R * 0.15) dy += (j % 2 ? -1 : 1) * R * 0.3;
              const d = Math.hypot(dx, dy);
              const gap = 2 * R - d;
              if (gap <= 0) continue;
              const nx = dx / d;
              const ny = dy / d;
              const wa = a.held ? 0 : b.held ? 1 : 0.5;
              a.x -= nx * gap * wa;
              a.y -= ny * gap * wa;
              b.x += nx * gap * (1 - wa);
              b.y += ny * gap * (1 - wa);
              const v = pass ? 0 : (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
              if (v <= 0) continue;
              const k = v * 0.75;
              if (!a.held) { a.vx -= k * nx; a.vy -= k * ny; }
              if (!b.held) { b.vx += k * nx; b.vy += k * ny; }
            }
          }
          balls.forEach((b) => {
            b.x = clamp(b.x, R, W - R);
            if (b.y > H - R) b.y = H - R;
            if (g < 0 && b.y < R) b.y = R;
          });
        }
      };
      let started = false;
      tickers.push((dt) => {
        if (!seen.on) return;
        if (!started && pit.getBoundingClientRect().top < innerHeight * 0.75) started = true;
        if (!started) return;
        // Scroll mengguncang kolam.
        if (Math.abs(scrollV) > 250) {
          balls.forEach((b) => {
            if (b.held) return;
            b.vy -= clamp(scrollV, -2500, 2500) * dt * 2.2;
            b.vx += rand(-1, 1) * clamp(Math.abs(scrollV), 0, 2500) * dt * 0.8;
          });
        }
        for (let i = 0; i < 3; i++) step(dt / 3);
        draw();
      });
      flip.addEventListener('click', () => {
        g = -g;
        flip.setAttribute('aria-pressed', String(g < 0));
        balls.forEach((b) => { b.vx += rand(-260, 260); });
      });
    }
  }

  /* ---------- Bug yang bisa diburu ---------- */
  {
    const button = $('#fx-bugs');
    const TICKETS = {
      about: 'Tombol lari saat mau diklik',
      experience: 'Request disetujui sebelum diajukan',
      portfolio: 'Di laptop developer jalan normal',
      skills: 'Logo bisa dilempar, tidak ada di requirement',
      contact: 'Cuma muncul hari Jumat sore'
    };
    const SVG = `<svg viewBox="0 0 24 24" aria-hidden="true">
      <path class="leg" d="M8 10 4 7M8 13H3M8 16l-4 3"/><path class="leg b" d="M16 10l4-3M16 13h5M16 16l4 3"/>
      <path d="M10.5 5 9 2.5M13.5 5 15 2.5" stroke="#1c1616" stroke-width="1.2" stroke-linecap="round"/>
      <circle cx="12" cy="6.6" r="2.6" fill="#1c1616"/><ellipse cx="12" cy="14" rx="4.8" ry="6.4" fill="#7b1e34"/>
      <path d="M12 8v12.3" stroke="#1c1616" stroke-width="1"/></svg>`;
    let bugs = [];
    const label = () => {
      button.textContent = bugs.length ? `${bugs.length} bug` : 'Ulangi';
    };
    const pose = (b) => {
      b.el.style.transform = `translate(${b.x}px, ${b.y}px) rotate(${b.a + Math.PI / 2}rad)`;
    };
    const spawn = () => {
      bugs = Object.entries(TICKETS).map(([id, title]) => {
        const host = $(`#${id}`);
        host.classList.add('fx-host');
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'bug';
        el.innerHTML = SVG;
        el.setAttribute('aria-label', 'Bug, klik untuk memperbaiki');
        const bug = { el, host, x: host.clientWidth * rand(0.45, 0.85), y: rand(20, 80), a: rand(-0.6, 0.6), seen: onScreen(host) };
        el.addEventListener('click', () => {
          bugs = bugs.filter((b) => b !== bug);
          el.disabled = true;
          tip(el, 'Fixed', title, 2200);
          label();
          const at = el.style.transform;
          el.animate([
            { transform: at },
            { transform: `${at} scale(1.5, .2)`, offset: 0.06 },
            { transform: `${at} scale(1.5, .2)`, offset: 0.8 },
            { transform: `${at} scale(1.5, .2)`, opacity: 0 }
          ], { duration: 2200, fill: 'forwards' }).finished.then(() => el.remove());
        });
        host.append(el);
        pose(bug);
        return bug;
      });
      label();
    };
    button.addEventListener('click', () => {
      if (!bugs.length) spawn();
      else bugs[0].el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'center' });
    });
    spawn();
    let mouse = null;
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') mouse = [e.clientX, e.clientY]; });
    if (!calm) {
      tickers.push((dt) => bugs.forEach((b) => {
        if (!b.seen.on) return;
        const W = b.host.clientWidth - 44;
        const H = b.host.clientHeight - 44;
        let speed = 45;
        b.a += rand(-3.2, 3.2) * dt;
        if (mouse) {
          const [cx, cy] = centre(b.el);
          const dx = cx - mouse[0];
          const dy = cy - mouse[1];
          const d = Math.hypot(dx, dy);
          // Kabur saat kursor mendekat, tapi melambat begitu kena supaya bisa diklik.
          if (d <= 30) speed = 14;
          else if (d < 140) {
            const away = Math.atan2(dy, dx) - b.a;
            b.a += Math.atan2(Math.sin(away), Math.cos(away)) * 5 * dt;
            speed = 120;
          }
        }
        b.x += Math.cos(b.a) * speed * dt;
        b.y += Math.sin(b.a) * speed * dt;
        if (b.x < 0 || b.x > W) { b.a = Math.PI - b.a; b.x = clamp(b.x, 0, W); }
        if (b.y < 0 || b.y > H) { b.a = -b.a; b.y = clamp(b.y, 0, H); }
        pose(b);
      }));
    }
  }

  requestAnimationFrame(loop);
})();
