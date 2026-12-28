const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const raiz = document.documentElement;
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const WHATSAPP = '5561982113281';

/* Rolagem: barra de progresso e linha da trilha */
const trilha = $('.trilha');
function rolar() {
  const total = raiz.scrollHeight - innerHeight;
  raiz.style.setProperty('--rolagem', total > 0 ? scrollY / total : 0);
  const r = trilha.getBoundingClientRect();
  trilha.style.setProperty('--trilha', Math.min(1, Math.max(0, (innerHeight * 0.7 - r.top) / r.height)));
}
addEventListener('scroll', rolar, { passive: true });
rolar();

/* Elementos que surgem e números que contam */
function contar(el) {
  const fim = +el.dataset.conta, ini = performance.now();
  (function passo(t) {
    const p = Math.min(1, Math.max(0, (t - ini) / 1200));
    el.textContent = Math.round(fim * (1 - (1 - p) ** 3));
    if (p < 1) requestAnimationFrame(passo);
  })(ini);
}
const olho = new IntersectionObserver((itens) => itens.forEach((i) => {
  if (!i.isIntersecting) return;
  i.target.classList.add('visto');
  const n = i.target.querySelector('[data-conta]');
  if (n && !calmo) contar(n);
  olho.unobserve(i.target);
}), { threshold: 0.15 });
$$('.revela').forEach((el) => olho.observe(el));

/* Luz do mouse, cartões 3D e botões magnéticos */
if (!calmo && matchMedia('(pointer: fine)').matches) {
  addEventListener('pointermove', (e) => {
    raiz.style.setProperty('--mx', e.clientX + 'px');
    raiz.style.setProperty('--my', e.clientY + 'px');
  });
  const mover = (seletor, fn, zerar) => $$(seletor).forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      fn(el, (e.clientX - r.left) / r.width - 0.5, (e.clientY - r.top) / r.height - 0.5);
    });
    el.addEventListener('pointerleave', () => zerar(el));
  });
  mover('.cartao', (el, x, y) => {
    el.style.setProperty('--ry', x * 10 + 'deg');
    el.style.setProperty('--rx', -y * 10 + 'deg');
  }, (el) => el.removeAttribute('style'));
  mover('.ima', (el, x, y) => { el.style.translate = `${x * 10}px ${y * 8}px`; }, (el) => { el.style.translate = ''; });
}

/* Céu de partículas do topo */
(function ceu() {
  const tela = $('#ceu'), ctx = tela.getContext('2d');
  let w, h, pontos, visivel = true, rodando = false;
  const mouse = { x: -999, y: -999 };
  function medir() {
    const d = Math.min(devicePixelRatio || 1, 2);
    w = tela.clientWidth; h = tela.clientHeight;
    tela.width = w * d; tela.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    pontos = Array.from({ length: Math.min(90, Math.round(w / 16)) }, () => ({
      x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4
    }));
    desenhar();
  }
  function desenhar() {
    ctx.clearRect(0, 0, w, h);
    pontos.forEach((p, i) => {
      if (!calmo) { p.x = (p.x + p.vx + w) % w; p.y = (p.y + p.vy + h) % h; }
      ctx.fillStyle = '#7c5cff';
      ctx.fillRect(p.x, p.y, 2, 2);
      for (const q of [...pontos.slice(i + 1), mouse]) {
        const dist = Math.hypot(p.x - q.x, p.y - q.y);
        if (dist < 120) {
          ctx.strokeStyle = `rgba(90,140,255,${(1 - dist / 120) * 0.35})`;
          ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
        }
      }
    });
  }
  function laco() {
    if (!visivel || calmo) { rodando = false; return; }
    desenhar();
    requestAnimationFrame(laco);
  }
  const ligar = () => { if (!rodando) { rodando = true; requestAnimationFrame(laco); } };
  tela.parentElement.addEventListener('pointermove', (e) => {
    const r = tela.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
  });
  new IntersectionObserver(([i]) => { visivel = i.isIntersecting; if (visivel) ligar(); }).observe(tela);
  addEventListener('resize', medir);
  medir(); ligar();
})();

/* Demonstração do topo: o código é digitado e o site aparece */
(function demo() {
  const passos = [
    ['<h1>Oi, eu sou a web!</h1>\n', ''],
    ['<p>Meu primeiro site.</p>\n', ''],
    ['<button>Curtir</button>\n', ''],
    ['', '<style>\n  body { font-family: sans-serif;\n    text-align: center; padding: 24px;\n'],
    ['', '    background: #1b1446; color: white; }\n'],
    ['', '  h1 { color: #22d3ee; }\n'],
    ['', '  button { border: 0; padding: 10px 24px;\n    border-radius: 99px;\n    background: #ff5ca8; color: white; }\n</style>']
  ];
  const alvo = $('#digitando'), quadro = $('#previaHero');
  const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const colorir = (t) => escapar(t)
    .replace(/&lt;\/?[a-z0-9]+>?/g, '<span class="t">$&</span>')
    .replace(/#[0-9a-f]{6}|white|sans-serif|center/g, '<span class="s">$&</span>');
  let html = '', css = '', texto = '';
  const mostrar = () => { quadro.srcdoc = '<meta charset="utf-8">' + css + (css.endsWith('</style>') ? '' : '}</style>') + html; };
  const esperar = (ms) => new Promise((ok) => setTimeout(ok, ms));
  async function rodar() {
    do {
      html = css = texto = '';
      for (const [h, c] of passos) {
        const trecho = h || c;
        for (let i = 0; i < trecho.length; i += 2) {
          texto += trecho.slice(i, i + 2);
          if (!calmo) { alvo.innerHTML = colorir(texto); await esperar(28); }
        }
        html += h; css += c;
        alvo.innerHTML = colorir(texto);
        mostrar();
        if (!calmo) await esperar(500);
      }
      if (!calmo) await esperar(6000);
    } while (!calmo);
  }
  rodar();
})();

/* Laboratório: editor com prévia ao vivo */
(function lab() {
  const HTML = '<div class="cartao">\n  <h1>Meu primeiro site</h1>\n  <p>Feito por mim!</p>\n  <button>Saiba mais</button>\n</div>';
  const css = (cor, raio) => `:root {\n  --cor: ${cor};\n  --raio: ${raio}px;\n}\nbody {\n  font-family: sans-serif;\n  display: grid;\n  place-items: center;\n  min-height: 90vh;\n  margin: 0;\n}\n.cartao {\n  border: 3px solid var(--cor);\n  border-radius: var(--raio);\n  padding: 24px;\n  margin: 16px;\n  text-align: center;\n}\nh1 { color: var(--cor); }\nbutton {\n  background: var(--cor);\n  color: white;\n  border: 0;\n  border-radius: var(--raio);\n  padding: 10px 22px;\n}`;
  const h = $('#edHtml'), c = $('#edCss'), cor = $('#cCor'), raio = $('#cRaio'), quadro = $('#previa');
  const atualizar = () => {
    quadro.srcdoc = `<meta charset="utf-8"><meta name="viewport" content="width=device-width"><style>${c.value}</style>${h.value}`;
  };
  const iniciar = () => { h.value = HTML; cor.value = '#7c5cff'; raio.value = 14; c.value = css(cor.value, 14); atualizar(); };
  const ajustar = () => {
    c.value = c.value.replace(/--cor:[^;]*;/, `--cor: ${cor.value};`).replace(/--raio:[^;]*;/, `--raio: ${raio.value}px;`);
    atualizar();
  };
  h.addEventListener('input', atualizar);
  c.addEventListener('input', atualizar);
  cor.addEventListener('input', ajustar);
  raio.addEventListener('input', ajustar);
  $('#resetar').addEventListener('click', iniciar);
  const marcar = (grupo, botao) => grupo.forEach((b) => {
    b.classList.toggle('ativa', b === botao);
    b.setAttribute('aria-pressed', b === botao);
  });
  $$('[data-aba]').forEach((b) => b.addEventListener('click', () => {
    marcar($$('[data-aba]'), b);
    h.hidden = b.dataset.aba !== 'html';
    c.hidden = b.dataset.aba !== 'css';
  }));
  $$('[data-larg]').forEach((b) => b.addEventListener('click', () => {
    marcar($$('[data-larg]'), b);
    quadro.style.width = b.dataset.larg;
  }));
  iniciar();
})();

/* Certificado com o nome digitado */
$('#nomeCert').addEventListener('input', (e) => {
  $('#certNome').textContent = e.target.value.trim() || 'Seu nome aqui';
});

/* Inscrição pelo WhatsApp e confete */
function confete(x, y) {
  if (calmo) return;
  const cores = ['#22d3ee', '#7c5cff', '#ff5ca8', '#ffd166', '#34d399'];
  for (let i = 0; i < 90; i++) {
    const p = document.createElement('i');
    p.className = 'confete';
    Object.assign(p.style, { left: x + 'px', top: y + 'px', background: cores[i % 5] });
    document.body.append(p);
    const dx = (Math.random() - 0.5) * 520, dy = -Math.random() * 340 - 60;
    p.animate([
      { transform: 'translate(0,0)', opacity: 1 },
      { transform: `translate(${dx}px,${dy}px) rotate(${Math.random() * 500}deg)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${dx * 1.3}px,${dy + 520}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }
    ], { duration: 1500 + Math.random() * 700, easing: 'ease-out' }).onfinish = () => p.remove();
  }
}
$('#form').addEventListener('submit', (e) => {
  e.preventDefault();
  const d = new FormData(e.target);
  const msg = `Olá! Quero me inscrever no Curso HTML5 e CSS3.\nNome: ${d.get('nome')}\nWhatsApp: ${d.get('zap')}\nE-mail: ${d.get('email')}\nInvestimento: R$ 300,00`;
  const url = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
  const r = e.submitter.getBoundingClientRect();
  confete(r.left + r.width / 2, r.top);
  window.open(url, '_blank', 'noopener');
  const link = Object.assign(document.createElement('a'), { href: url, target: '_blank', rel: 'noopener', textContent: 'toque aqui' });
  $('#status').replaceChildren('Abrindo o WhatsApp. Se não abrir, ', link, '.');
});

/* Menu do celular */
const botaoMenu = $('#abrirMenu'), menu = $('#menu');
const fecharMenu = () => { menu.classList.remove('aberto'); botaoMenu.setAttribute('aria-expanded', 'false'); };
botaoMenu.addEventListener('click', () => botaoMenu.setAttribute('aria-expanded', menu.classList.toggle('aberto')));
menu.addEventListener('click', (e) => { if (e.target.closest('a')) fecharMenu(); });
addEventListener('keydown', (e) => { if (e.key === 'Escape') fecharMenu(); });

/* Tema claro/escuro com transição circular */
$('#tema').addEventListener('click', (e) => {
  const trocar = () => {
    const tema = raiz.dataset.tema === 'claro' ? 'escuro' : 'claro';
    raiz.dataset.tema = tema;
    try { localStorage.tema = tema; } catch {}
  };
  if (!document.startViewTransition || calmo) return trocar();
  const x = e.clientX, y = e.clientY;
  document.startViewTransition(trocar).ready.then(() => {
    raiz.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(150% at ${x}px ${y}px)`] },
      { duration: 700, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' }
    );
  });
});

/* Aplicativo instalável (só funciona depois de publicado em https) */
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
let convite;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); convite = e; $('#instalar').hidden = false; });
$('#instalar').addEventListener('click', () => { convite.prompt(); $('#instalar').hidden = true; });
