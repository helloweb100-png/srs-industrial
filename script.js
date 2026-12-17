/* ==========================================================
   SRS INDUSTRIAL · motor de movimiento y comportamiento
   Todo el contenido es visible sin JS; aquí solo se mejora.
   ========================================================== */

/* Número de WhatsApp: ÚNICO lugar donde vive (formato 52 + 10 dígitos) */
const WHATSAPP_NUMBER = "526631178561";

(function () {
  'use strict';

  const root = document.documentElement;
  const $ = (s, c) => (c || document).querySelector(s);
  const $$ = (s, c) => Array.from((c || document).querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const safe = (fn, nombre) => { try { fn(); } catch (e) { if (window.console) console.warn('[SRS] módulo omitido:', nombre, e); } };
  const pad2 = n => String(n).padStart(2, '0');

  let vh = window.innerHeight, vw = window.innerWidth;
  const ptr = { x: 0, y: 0, sx: 0, sy: 0 };

  /* ---------- WhatsApp ---------- */
  const waUrl = msg => 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(msg);
  function setWa(a) {
    if (!WHATSAPP_NUMBER) return;
    a.href = waUrl(a.dataset.msg || 'Hola SRS Industrial, quiero cotizar un servicio.');
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  }
  safe(() => {
    if (!WHATSAPP_NUMBER) {
      const f = $('#waFlot'); if (f) f.classList.add('oculto');
      const b = $('#f-enviar'); if (b) b.hidden = true;
      return;
    }
    $$('[data-wa]').forEach(setWa);
  }, 'whatsapp');

  /* ---------- Cargador ---------- */
  safe(() => {
    const cg = $('#cargador'), pct = $('#cgPct');
    let listo = false;
    const fin = () => { if (listo) return; listo = true; root.classList.add('is-ready'); };
    const quitar = () => { if (cg) cg.classList.add('fuera'); };
    const t0 = performance.now();
    (function tick(now) {
      const p = clamp((now - t0 - 100) / 1500, 0, 1);
      const e = 1 - Math.pow(1 - p, 2.2);
      if (pct) pct.textContent = String(Math.round(e * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
    setTimeout(fin, 1700);
    setTimeout(quitar, 2400);
    setTimeout(() => { fin(); quitar(); }, 2600);
  }, 'cargador');

  /* ---------- Engranes: dientes dibujados como paths ---------- */
  safe(() => {
    $$('[data-gear]').forEach(p => {
      const [cx, cy, ro, ri, n] = p.dataset.gear.split(',').map(Number);
      const step = Math.PI * 2 / n;
      let d = '';
      const pt = (r, a) => (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1);
      for (let i = 0; i < n; i++) {
        const a = i * step;
        d += (i ? 'L' : 'M') + pt(ri, a) + 'L' + pt(ro, a + step * .18) + 'L' + pt(ro, a + step * .42) + 'L' + pt(ri, a + step * .6);
      }
      p.setAttribute('d', d + 'Z');
    });
  }, 'engranes');

  /* ---------- Puntero (parallax) ---------- */
  safe(() => {
    window.addEventListener('pointermove', e => {
      ptr.x = (e.clientX / vw - .5) * 2;
      ptr.y = (e.clientY / vh - .5) * 2;
    }, { passive: true });
    window.addEventListener('deviceorientation', e => {
      if (e.gamma == null) return;
      ptr.x = clamp(e.gamma / 35, -1, 1);
      ptr.y = clamp(((e.beta || 0) - 45) / 35, -1, 1);
    }, { passive: true });
  }, 'puntero');

  /* ---------- Hero: banda transportadora en canvas ---------- */
  let heroFrame = null;
  safe(() => {
    const cv = $('#banda'), hero = $('#inicio');
    if (!cv || !cv.getContext) return;
    const ctx = cv.getContext('2d');
    let W = 0, H = 0, mobile = true;
    function size() {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = hero.clientWidth; H = hero.clientHeight;
      mobile = W < 720;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();
    window.addEventListener('resize', size);
    const boxes = [
      { ph: .02, lat: -.42, sc: 1, c: '#2E7BFF' }, { ph: .19, lat: .38, sc: .9, c: '#B9C3D6' },
      { ph: .37, lat: -.1, sc: 1.1, c: '#2E7BFF' }, { ph: .56, lat: .44, sc: .85, c: '#B9C3D6' },
      { ph: .72, lat: -.4, sc: 1, c: '#B9C3D6' }, { ph: .88, lat: .1, sc: 1.05, c: '#2E7BFF' }
    ];
    const sparks = [];
    const MAXS = mobile ? 18 : 45;
    const frac = v => v - Math.floor(v);
    let last = 0;

    function draw(time, dt) {
      const s = time * .09;
      const vpX = W * .5 + ptr.sx * W * .02, vpY = H * .36 + ptr.sy * H * .012;
      const hwB = W * (mobile ? .78 : .56);
      const at = t => ({ y: vpY + (H - vpY) * t, hw: hwB * t });
      ctx.clearRect(0, 0, W, H);

      // resplandor del punto de fuga
      let g = ctx.createRadialGradient(vpX, vpY, 0, vpX, vpY, W * .6);
      g.addColorStop(0, 'rgba(46,123,255,.30)'); g.addColorStop(1, 'rgba(46,123,255,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

      // piso de la banda
      g = ctx.createLinearGradient(0, vpY, 0, H);
      g.addColorStop(0, 'rgba(19,39,110,.15)'); g.addColorStop(1, 'rgba(10,26,79,.75)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(vpX - 1, vpY); ctx.lineTo(vpX + 1, vpY); ctx.lineTo(vpX + hwB, H); ctx.lineTo(vpX - hwB, H); ctx.closePath(); ctx.fill();

      // travesaños
      const N = 14;
      for (let k = 0; k < N; k++) {
        const u = frac(k / N + s), t = Math.pow(u, 2.2);
        if (t < .008) continue;
        const p = at(t);
        ctx.strokeStyle = 'rgba(185,195,214,' + (.1 + .35 * t).toFixed(3) + ')';
        ctx.lineWidth = 1 + 3 * t;
        ctx.beginPath(); ctx.moveTo(vpX - p.hw, p.y); ctx.lineTo(vpX + p.hw, p.y); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,' + (.05 * t).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(vpX - p.hw, p.y + 2 * t); ctx.lineTo(vpX + p.hw, p.y + 2 * t); ctx.stroke();
      }

      // rieles cromados
      const rail = (k, w, a) => {
        [-1, 1].forEach(sd => {
          const gr = ctx.createLinearGradient(0, vpY, 0, H);
          gr.addColorStop(0, 'rgba(185,195,214,0)'); gr.addColorStop(.5, 'rgba(242,245,250,' + a + ')'); gr.addColorStop(1, 'rgba(135,147,171,' + a + ')');
          ctx.strokeStyle = gr; ctx.lineWidth = w;
          ctx.beginPath(); ctx.moveTo(vpX, vpY); ctx.lineTo(vpX + sd * hwB * k, H); ctx.stroke();
        });
      };
      rail(1, 4, .95); rail(.9, 1.5, .5); rail(.28, 1, .25);

      // cajas isométricas
      const list = boxes.map(b => ({ b, t: Math.pow(frac(b.ph + s), 2.2) })).filter(o => o.t > .06).sort((a, c) => a.t - c.t);
      list.forEach(o => {
        const p = at(o.t), b = o.b;
        let al = clamp((o.t - .06) * 8, 0, 1) * (o.t > .88 ? clamp(1 - (o.t - .88) / .12, 0, 1) : 1);
        const x = vpX + b.lat * p.hw * .8, sz = p.hw * .3 * b.sc, hh = sz * .8, dp = sz * .25;
        ctx.globalAlpha = al;
        ctx.fillStyle = 'rgba(10,26,79,.95)'; ctx.strokeStyle = 'rgba(185,195,214,.8)'; ctx.lineWidth = Math.max(1, 2 * o.t);
        ctx.beginPath(); ctx.rect(x - sz / 2, p.y - hh, sz, hh); ctx.fill(); ctx.stroke();
        ctx.fillStyle = b.c === '#2E7BFF' ? 'rgba(46,123,255,.55)' : 'rgba(210,218,232,.6)';
        ctx.beginPath(); ctx.moveTo(x - sz / 2, p.y - hh); ctx.lineTo(x - sz / 2 + dp, p.y - hh - dp); ctx.lineTo(x + sz / 2 + dp, p.y - hh - dp); ctx.lineTo(x + sz / 2, p.y - hh); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(7,16,51,.95)';
        ctx.beginPath(); ctx.moveTo(x + sz / 2, p.y - hh); ctx.lineTo(x + sz / 2 + dp, p.y - hh - dp); ctx.lineTo(x + sz / 2 + dp, p.y - dp); ctx.lineTo(x + sz / 2, p.y); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = 'rgba(225,29,42,' + (.9) + ')'; ctx.lineWidth = Math.max(1, 2.4 * o.t);
        ctx.beginPath(); ctx.moveTo(x, p.y - hh); ctx.lineTo(x, p.y); ctx.stroke();
        ctx.globalAlpha = 1;
      });

      // chevrones rojos en el carril central
      const M = 7;
      for (let k = 0; k < M; k++) {
        const u = frac(k / M + s * 1), t = Math.pow(u, 2.2);
        if (t < .03) continue;
        const p = at(t), w = p.hw * .2, h = p.hw * .12;
        const fade = t > .92 ? clamp(1 - (t - .92) / .08, 0, 1) : 1;
        ctx.strokeStyle = 'rgba(225,29,42,' + ((.15 + .8 * t) * fade).toFixed(3) + ')';
        ctx.lineWidth = 2 + 7 * t; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(vpX - w, p.y - h); ctx.lineTo(vpX, p.y); ctx.lineTo(vpX + w, p.y - h); ctx.stroke();
      }

      // láser rojo que barre la banda cada 5 s
      const lt = (time % 5) / 5, ly = vpY + lt * (H - vpY), tl = (ly - vpY) / (H - vpY), hwL = hwB * tl;
      if (tl > .03) {
        const lg = ctx.createLinearGradient(0, ly - 36, 0, ly);
        lg.addColorStop(0, 'rgba(225,29,42,0)'); lg.addColorStop(1, 'rgba(225,29,42,.22)');
        ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(vpX - hwL, ly - 36); ctx.lineTo(vpX + hwL, ly - 36); ctx.lineTo(vpX + hwL, ly); ctx.lineTo(vpX - hwL, ly); ctx.fill();
        ctx.strokeStyle = 'rgba(255,90,99,.95)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(vpX - hwL, ly); ctx.lineTo(vpX + hwL, ly); ctx.stroke();
      }

      // chispas de soldadura
      if (dt > 0) {
        if (sparks.length < MAXS && Math.random() < .5) {
          const sd = Math.random() < .5 ? -1 : 1, t = .55 + Math.random() * .4, p = at(t);
          sparks.push({ x: vpX + sd * hwB * t, y: p.y, vx: (Math.random() - .5) * 110 + sd * 30, vy: -(70 + Math.random() * 170), life: 0, max: .6 + Math.random() * .7, g: 120 + Math.random() * 90 });
        }
        for (let i = sparks.length - 1; i >= 0; i--) {
          const q = sparks[i]; q.life += dt;
          if (q.life > q.max) { sparks.splice(i, 1); continue; }
          q.vy += 460 * dt; const px = q.x, py = q.y; q.x += q.vx * dt; q.y += q.vy * dt;
          const a = 1 - q.life / q.max;
          ctx.strokeStyle = 'rgba(255,' + Math.round(q.g) + ',40,' + a.toFixed(2) + ')';
          ctx.lineWidth = 1.6; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
    }
    heroFrame = (now) => {
      const time = now / 1000, dt = last ? Math.min(.05, time - last) : 0.016; last = time;
      draw(time, dt);
    };
    if (reduced) draw(1.8, 0);
  }, 'hero-canvas');

  /* ---------- Manifiesto: palabras que se encienden ---------- */
  const man = $('#manifiesto');
  let manWords = [];
  safe(() => {
    const el = $('#manTexto'); if (!el) return;
    (function wrap(node) {
      Array.from(node.childNodes).forEach(ch => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          ch.textContent.split(/(\s+)/).forEach(tk => {
            if (!tk) return;
            if (/^\s+$/.test(tk)) { frag.appendChild(document.createTextNode(' ')); return; }
            const sp = document.createElement('span'); sp.className = 'w'; sp.textContent = tk; frag.appendChild(sp);
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) wrap(ch);
      });
    })(el);
    manWords = $$('.w', el);
    if (reduced) manWords.forEach(w => w.style.opacity = 1);
  }, 'manifiesto-palabras');

  /* ---------- Servicios: pin horizontal ---------- */
  const serv = $('#servicios'), pista = $('#pista'), bandaRod = $('#bandaRod');
  let hpin = false, servDist = 0, servRange = 1;
  const cards = pista ? $$('.tarj', pista) : [];
  function calcServ() {
    if (!serv || !pista || reduced) return;
    serv.style.height = '';
    root.classList.add('hpin');
    pista.style.transform = 'translate3d(0,0,0)';
    const pin = $('.pin', serv);
    servDist = Math.max(0, pista.offsetWidth - vw);
    if (servDist < 40) { root.classList.remove('hpin'); serv.style.height = ''; hpin = false; return; }
    serv.style.height = (pin.offsetHeight + servDist) + 'px';
    servRange = Math.max(1, serv.offsetHeight - pin.offsetHeight);
    hpin = true;
  }

  /* ---------- Reveal (IO + respaldo por geometría) ---------- */
  const pendientes = new Set();
  function revelar(el) {
    if (el.classList.contains('is-in')) return;
    el.classList.add('is-in'); pendientes.delete(el);
    if (el.classList.contains('tablero')) contar(el);
  }
  function contar(cont) {
    $$('[data-count]', cont).forEach(sp => {
      const to = +sp.dataset.count;
      if (reduced) { sp.textContent = to; return; }
      if (window.anime) {
        const o = { v: 0 };
        window.anime({ targets: o, v: to, round: 1, duration: 1800, delay: 200, easing: 'easeOutExpo', update: () => { sp.textContent = o.v; }, complete: () => { sp.textContent = to; } });
      } else {
        const t0 = performance.now();
        (function f(n) { const p = clamp((n - t0) / 1800, 0, 1); sp.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); else sp.textContent = to; })(t0);
      }
    });
  }
  function porGeometria() {
    pendientes.forEach(el => {
      const r = el.getBoundingClientRect();
      if (r.bottom > 0 && r.top < vh * .94) revelar(el);
    });
  }
  safe(() => {
    const els = $$('.rv, .foto, .tablero');
    $$('.foto .cortina').forEach((c, i) => { c.style.transitionDelay = (i % 3) * 90 + 'ms'; });
    $$('.paso-c').forEach((c, i) => c.style.setProperty('--d', 80));
    els.forEach(e => pendientes.add(e));
    if (reduced || !('IntersectionObserver' in window)) { els.forEach(revelar); return; }
    const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) { revelar(en.target); io.unobserve(en.target); } }), { threshold: .12, rootMargin: '0px 0px -4% 0px' });
    els.forEach(e => io.observe(e));
    let tick = false;
    const f = () => { if (tick) return; tick = true; requestAnimationFrame(() => { tick = false; porGeometria(); }); };
    window.addEventListener('scroll', f, { passive: true });
    window.addEventListener('resize', f);
    [600, 1500, 2200, 3500].forEach(ms => setTimeout(porGeometria, ms));
  }, 'reveal');

  /* ---------- Header, menú y progreso ---------- */
  const hd = $('#hd'), burger = $('#burger'), menu = $('#menu');
  const temaSecs = $$('[data-tema]');
  let lastY = window.scrollY, menuAbierto = false;
  function abrirMenu(v) {
    if (!menu) return;
    menuAbierto = v;
    burger.classList.toggle('abierto', v);
    burger.setAttribute('aria-expanded', String(v));
    burger.setAttribute('aria-label', v ? 'Cerrar menú' : 'Abrir menú');
    hd.classList.toggle('menu-abierto', v);
    document.body.style.overflow = v ? 'hidden' : '';
    if (v) { menu.hidden = false; requestAnimationFrame(() => requestAnimationFrame(() => menu.classList.add('abierto'))); hd.classList.remove('oculto'); }
    else { menu.classList.remove('abierto'); setTimeout(() => { if (!menuAbierto) menu.hidden = true; }, 420); }
  }
  safe(() => {
    if (burger) burger.addEventListener('click', () => abrirMenu(!menuAbierto));
    if (menu) $$('a', menu).forEach(a => a.addEventListener('click', () => abrirMenu(false)));
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && menuAbierto) abrirMenu(false); });
  }, 'menu');
  function actualizarHeader(y) {
    if (menuAbierto) return;
    const d = y - lastY;
    if (Math.abs(d) > 6) {
      if (d > 0 && y > 140) hd.classList.add('oculto'); else hd.classList.remove('oculto');
      lastY = y;
    }
    let claro = false;
    for (const s of temaSecs) {
      const r = s.getBoundingClientRect();
      if (r.top <= 32 && r.bottom > 32) { claro = s.dataset.tema === 'claro'; break; }
    }
    hd.classList.toggle('claro', claro);
  }

  /* ---------- Nave interactiva ---------- */
  safe(() => {
    const plano = $('#plano'); if (!plano) return;
    const boq = $('#boq', plano);
    if (boq) {
      const NS = 'http://www.w3.org/2000/svg';
      for (let i = 0; i < 11; i++) {
        const x = 100 + 55 * i;
        const st = document.createElementNS(NS, 'path'); st.setAttribute('d', 'M' + x + ' 150v6'); st.setAttribute('class', 'trazo rojo-t'); boq.appendChild(st);
        const c = document.createElementNS(NS, 'circle'); c.setAttribute('cx', x); c.setAttribute('cy', 160); c.setAttribute('r', 4); c.setAttribute('class', 'boq'); boq.appendChild(c);
        const g = document.createElementNS(NS, 'circle'); g.setAttribute('cx', x); g.setAttribute('cy', 168); g.setAttribute('r', 2.5); g.setAttribute('class', 'gota'); g.style.animationDelay = (i * .09).toFixed(2) + 's'; boq.appendChild(g);
      }
    }
    const Z = [
      ['Obra civil en naves industriales', 'Pisos, bases, muros y adecuaciones listos para recibir tu operación.'],
      ['Herrería industrial', 'Estructuras, soportes, escaleras y guardas hechas a la medida.'],
      ['Sistema contra incendios', 'Redes, bombas y equipo instalados para proteger tu nave, tu gente y tu inventario.'],
      ['Pintura a naves industriales', 'Protección y acabado profesional para estructuras, muros y techos.'],
      ['Instalación de maquinaria', 'Colocación, nivelación, anclaje y arranque de equipo pesado.'],
      ['Automatización', 'Controles y sensores para que tu proceso corra con precisión y sin tropiezos.'],
      ['Instalaciones electromecánicas', 'Motores, tableros, tuberías y conexiones trabajando como un solo sistema.'],
      ['Acero inoxidable', 'Fabricación y acabados en inoxidable: limpios, resistentes y listos para uso intensivo.']
    ];
    const zonas = $$('.zona', plano), pts = $$('.pt', plano), chips = $$('.chip-z');
    const det = $('#det'), fo = $('#detFolio'), ti = $('#detTit'), tx = $('#detTxt'), cta = $('#detCta'), chipsBox = $('#chips');
    let act = -1, pausa = 0;
    function set(i, usuario) {
      if (usuario) pausa = performance.now() + 10000;
      if (i === act) return;
      const prev = act; act = i;
      plano.classList.add('act');
      zonas.forEach(z => z.classList.toggle('on', +z.dataset.z === i));
      pts.forEach(p => p.classList.toggle('on', +p.dataset.z === i));
      chips.forEach(c => { const on = +c.dataset.z === i; c.classList.toggle('on', on); c.setAttribute('aria-selected', String(on)); });
      const ch = chips[i];
      if (ch && chipsBox && chipsBox.scrollWidth > chipsBox.clientWidth) chipsBox.scrollTo({ left: ch.offsetLeft - chipsBox.clientWidth / 2 + ch.clientWidth / 2, behavior: 'smooth' });
      const upd = () => {
        fo.textContent = pad2(i + 1) + ' / 08'; ti.textContent = Z[i][0]; tx.textContent = Z[i][1];
        cta.dataset.msg = 'Hola SRS Industrial, quiero cotizar: ' + Z[i][0] + '.'; setWa(cta);
        det.classList.remove('cambia');
      };
      if (prev < 0 || reduced) upd(); else { det.classList.add('cambia'); setTimeout(upd, 260); }
    }
    chips.forEach(c => c.addEventListener('click', () => set(+c.dataset.z, true)));
    pts.forEach(p => p.addEventListener('click', () => set(+p.dataset.z, true)));
    zonas.forEach(z => z.addEventListener('click', () => set(+z.dataset.z, true)));
    set(0, false);
    if (!reduced) setInterval(() => {
      if (document.hidden || performance.now() < pausa) return;
      const r = plano.getBoundingClientRect();
      if (r.bottom < 0 || r.top > vh) return;
      set((act + 1) % 8, false);
    }, 3200);
  }, 'nave');

  /* ---------- FAQ: una abierta a la vez ---------- */
  safe(() => {
    const ds = $$('.faq-lista details');
    ds.forEach(d => d.addEventListener('toggle', () => { if (d.open) ds.forEach(o => { if (o !== d) o.open = false; }); }));
  }, 'faq');

  /* ---------- Formulario -> WhatsApp ---------- */
  safe(() => {
    const form = $('#form'), msg = $('#formMsg'); if (!form) return;
    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!WHATSAPP_NUMBER) { msg.textContent = 'El envío por WhatsApp no está disponible por ahora. Llámanos o escríbenos por correo.'; return; }
      const nombre = form.nombre.value.trim();
      if (!nombre) { msg.textContent = 'Cuéntanos tu nombre para poder atenderte.'; form.nombre.focus(); return; }
      const emp = form.empresa.value.trim(), tel = form.tel.value.trim(), serv = form.servicio.value, ciu = form.ciudad.value.trim(), m = form.mensaje.value.trim();
      let t = (form.urgente.checked ? 'URGENTE. ' : '') + 'Hola SRS Industrial, soy ' + nombre + (emp ? ' de ' + emp : '') + '. Necesito: ' + (serv || 'una cotización') + '. Ciudad: ' + (ciu || 'por confirmar') + '.';
      if (m) t += ' Mensaje: ' + m + '.';
      if (tel) t += ' Mi teléfono: ' + tel + '.';
      msg.textContent = 'Abriendo WhatsApp con tu mensaje…';
      window.open(waUrl(t), '_blank', 'noopener');
    });
  }, 'formulario');

  /* ---------- Magnético, spotlight, tilt ---------- */
  safe(() => {
    if (!finePointer || reduced) return;
    $$('.magnetico').forEach(b => {
      b.addEventListener('pointermove', e => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--bx', clamp((e.clientX - r.left - r.width / 2) * .22, -10, 10) + 'px');
        b.style.setProperty('--by', clamp((e.clientY - r.top - r.height / 2) * .3, -8, 8) + 'px');
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--bx', '0px'); b.style.setProperty('--by', '0px'); });
    });
    $$('.spot').forEach(s => s.addEventListener('pointermove', e => {
      const r = s.getBoundingClientRect();
      s.style.setProperty('--mx', (e.clientX - r.left) + 'px'); s.style.setProperty('--my', (e.clientY - r.top) + 'px');
    }));
    const tilt = (el, max) => {
      el.addEventListener('pointermove', e => {
        const r = el.getBoundingClientRect();
        el.style.setProperty('--ry', ((e.clientX - r.left) / r.width - .5) * max + 'deg');
        el.style.setProperty('--rx', -((e.clientY - r.top) / r.height - .5) * max + 'deg');
      });
      el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    };
    cards.forEach(c => tilt(c, 8));
    $$('.foto').forEach(f => tilt(f, 6));
  }, 'interaccion');

  /* ---------- WhatsApp flotante: etiqueta a los 4 s ---------- */
  setTimeout(() => { const f = $('#waFlot'); if (f && vw >= 1024) f.classList.add('label-on'); }, 4000);

  /* ---------- Bucle principal ---------- */
  const caso = $('#caso'), casoSt = caso && $('.caso-sticky', caso), casoTxt = $('#casoTxt');
  const manCta = $('.man-cta'), hero = $('#inicio');
  const servIdx = $('#servIdx'), servBarra = $('#servBarra');
  const fotos = $$('.foto'), el1 = $('.el1'), el2 = $('.el2'), emer = $('#emergencias');
  const metLista = $('#metLista'), metFill = $('#metFill'), pasos = $$('.paso');
  const reactor = $('#reactor');
  const prog = $('#progreso');
  const sm = {};
  const smooth = (k, t, f) => { f = reduced ? 1 : (f || .12); if (!(k in sm)) sm[k] = t; sm[k] += (t - sm[k]) * f; if (Math.abs(t - sm[k]) < .0004) sm[k] = t; return sm[k]; };
  const near = r => r.bottom > -vh * .3 && r.top < vh * 1.3;
  let lastCard = -1, lastIdx = -1;

  function loop(now) {
    const y = window.scrollY;
    ptr.sx += (ptr.x - ptr.sx) * .06; ptr.sy += (ptr.y - ptr.sy) * .06;

    if (prog) { const dh = document.documentElement.scrollHeight - vh; prog.firstElementChild.style.setProperty('--pg', dh > 0 ? clamp(y / dh, 0, 1).toFixed(4) : 0); if (prog.firstElementChild) prog.style.setProperty('--pg', dh > 0 ? clamp(y / dh, 0, 1).toFixed(4) : 0); }
    actualizarHeader(y);

    // hero
    if (hero) {
      const r = hero.getBoundingClientRect();
      if (r.bottom > 0 && !document.hidden) {
        if (heroFrame && !reduced) heroFrame(now);
        if (reactor && vw >= 1024) { reactor.style.setProperty('--ry', (ptr.sx * 8).toFixed(2) + 'deg'); reactor.style.setProperty('--rx', (-ptr.sy * 8).toFixed(2) + 'deg'); }
      }
    }

    // manifiesto
    if (man && !reduced) {
      const r = man.getBoundingClientRect();
      if (near(r)) {
        const p = smooth('man', clamp(-r.top / (r.height - vh), 0, 1));
        man.style.setProperty('--p', p.toFixed(4));
        man.style.setProperty('--py', ((.5 - p) * 90).toFixed(1) + 'px');
        const n = manWords.length, pr = clamp(p * 1.25, 0, 1) * n;
        for (let i = 0; i < n; i++) manWords[i].style.opacity = (.18 + .82 * clamp(pr - i, 0, 1)).toFixed(3);
        if (manCta) manCta.classList.toggle('is-in', p > .9);
      }
    } else if (manCta) manCta.classList.add('is-in');

    // servicios
    if (serv && hpin) {
      const r = serv.getBoundingClientRect();
      if (near(r)) {
        const p = smooth('serv', clamp(-r.top / servRange, 0, 1), .1);
        pista.style.transform = 'translate3d(' + (-p * servDist).toFixed(1) + 'px,0,0)';
        if (bandaRod) bandaRod.style.backgroundPosition = (-p * servDist).toFixed(1) + 'px 0, 0 0';
        if (servBarra) servBarra.style.setProperty('--sp', p.toFixed(4));
        let best = 0, bd = 1e9;
        cards.forEach((c, i) => { const b = c.getBoundingClientRect(); const d = Math.abs(b.left + b.width / 2 - vw / 2); if (d < bd) { bd = d; best = i; } });
        if (best !== lastCard) { cards.forEach((c, i) => c.classList.toggle('on', i === best)); lastCard = best; }
        const idx = Math.min(best + 1, 11);
        if (idx !== lastIdx && servIdx) { servIdx.textContent = pad2(idx); lastIdx = idx; }
      }
    }

    // caso en grande
    if (caso && !reduced) {
      const r = caso.getBoundingClientRect();
      if (near(r)) {
        const p = smooth('caso', clamp(-r.top / (r.height - vh), 0, 1));
        const v = clamp(p / .8, 0, 1);
        casoSt.style.setProperty('--p', v.toFixed(4));
        if (casoTxt) casoTxt.classList.toggle('is-in', v > .7);
      }
    } else if (casoTxt) casoTxt.classList.add('is-in');

    // fotos del bento (parallax interno)
    if (!reduced) fotos.forEach(f => {
      const r = f.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;
      const rel = clamp(((r.top + r.height / 2) - vh / 2) / (vh / 2 + r.height / 2), -1, 1);
      f.style.setProperty('--py', (rel * -6).toFixed(2) + '%');
    });

    // emergencias
    if (emer && el1 && !reduced) {
      const r = emer.getBoundingClientRect();
      if (near(r)) {
        const rel = clamp((r.top + r.height / 2 - vh / 2) / vh, -1, 1);
        const k = vw * .08;
        el1.style.setProperty('--tx', (rel * -k).toFixed(1) + 'px');
        el2.style.setProperty('--tx', (rel * k).toFixed(1) + 'px');
      }
    }

    // método
    if (metLista) {
      const r = metLista.getBoundingClientRect();
      if (near(r)) {
        const lineY = vh * .6;
        const p = reduced ? 1 : smooth('met', clamp((lineY - r.top) / r.height, 0, 1), .14);
        if (metFill) metFill.style.setProperty('--mp', p.toFixed(4));
        pasos.forEach(ps => { const n = $('.nodo', ps).getBoundingClientRect(); ps.classList.toggle('on', n.top + n.height / 2 <= lineY + 4); });
      }
    }

    requestAnimationFrame(loop);
  }

  /* ---------- Arranque ---------- */
  function medir() { vh = window.innerHeight; vw = window.innerWidth; calcServ(); }
  window.addEventListener('resize', () => { medir(); });
  window.addEventListener('orientationchange', () => setTimeout(medir, 250));
  window.addEventListener('load', () => { medir(); setTimeout(porGeometria, 300); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => setTimeout(medir, 50));
  medir();
  if (reduced) { pasos.forEach(p => p.classList.add('on')); cards.forEach(c => c.classList.add('on')); }
  requestAnimationFrame(loop);
  window.__srsOk = true;
})();
