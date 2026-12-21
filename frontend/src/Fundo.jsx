/* eslint-disable react/prop-types -- o projeto não usa prop-types */
import { useEffect, useRef } from 'react';

// Fundo animado das telas do menu, na linguagem dos efeitos:
// - a constelação do efeito 6: bolinhas numa esfera que gira devagar, ligadas
//   por uma linha só, com cor por profundidade (vermelho no fundo, cinza na frente);
// - com `raios`, os raios do efeito 3: cada movimento do mouse dispara um raio
//   do centro até o cursor, que gira e some com a idade.
// O centro é o elemento de `centroRef` (ex.: o botão Play) ou o ponto (cx, cy),
// em fração da tela. Com prefers-reduced-motion, desenha um quadro parado.

const COR_FUNDO = [122, 0, 16];    // #7a0010
const COR_FRENTE = [187, 187, 187]; // #bbbbbb

const NUM_BOLINHAS = 140;
const RAIO_ESFERA = 0.34;  // fração do menor lado da tela
const GIRO = 0.12;         // rad/s

const RAIO_VIDA = 2.8;     // s
const RAIO_DISPARO = 0.15; // s para o raio chegar ao cursor
const RAIO_PASSO = 8;      // px que o mouse anda entre um raio e outro
const RAIO_GIRO = 0.18;    // rad/s
const RAIO_MAX = 160;

function cor(t, alfa) {
  const c = COR_FUNDO.map((v, i) => Math.round(v + (COR_FRENTE[i] - v) * t));
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alfa})`;
}

function direcaoAleatoria() {
  let x, y, z, d;
  do {
    x = Math.random() * 2 - 1;
    y = Math.random() * 2 - 1;
    z = Math.random() * 2 - 1;
    d = Math.hypot(x, y, z);
  } while (d > 1 || d < 0.01);
  return { x: x / d, y: y / d, z: z / d };
}

export default function Fundo({ centroRef, cx = 0.5, cy = 0.5, raios = false, className = '' }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const pontos = Array.from({ length: NUM_BOLINHAS }, direcaoAleatoria);
    const feixe = [];
    let w = 0, h = 0;
    let mouse = null, ultimo = null;
    let giro = 0, inclinaX = 0, inclinaY = 0;
    let anterior = performance.now();
    let quadro = 0;

    function centro() {
      const el = centroRef && centroRef.current;
      if (el) {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
      }
      return { x: cx * w, y: cy * h };
    }

    function desenhar(dt) {
      ctx.clearRect(0, 0, w, h);
      const c = centro();
      const R = Math.min(w, h) * RAIO_ESFERA;
      const foco = R * 3.2;

      // Giro lento + inclinação suave na direção do mouse.
      giro += dt * GIRO;
      const alvoX = mouse ? ((mouse.y - c.y) / h) * 0.6 : 0;
      const alvoY = mouse ? ((mouse.x - c.x) / w) * 0.8 : 0;
      const f = Math.min(1, dt * 2);
      inclinaX += (alvoX - inclinaX) * f;
      inclinaY += (alvoY - inclinaY) * f;

      const a = giro + inclinaY, b = inclinaX;
      const cosA = Math.cos(a), sinA = Math.sin(a), cosB = Math.cos(b), sinB = Math.sin(b);
      const tela = pontos.map((p) => {
        const x1 = p.x * cosA + p.z * sinA;
        const z1 = -p.x * sinA + p.z * cosA;
        const y1 = p.y * cosB - z1 * sinB;
        const z2 = p.y * sinB + z1 * cosB;
        const s = foco / (foco - z2 * R);
        return { x: c.x + x1 * R * s, y: c.y + y1 * R * s, s, frente: (z2 + 1) / 2 };
      });

      // Uma linha só, passando por todas as bolinhas na ordem (como no efeito 6).
      ctx.lineWidth = 1;
      for (let i = 1; i < tela.length; i++) {
        const p = tela[i - 1], q = tela[i];
        const t = (p.frente + q.frente) / 2;
        ctx.strokeStyle = cor(t, 0.08 + 0.16 * t);
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(q.x, q.y);
        ctx.stroke();
      }
      for (const p of tela) {
        ctx.fillStyle = cor(p.frente, 0.35 + 0.55 * p.frente);
        ctx.beginPath();
        ctx.arc(p.x, p.y, (1 + 1.6 * p.frente) * p.s, 0, Math.PI * 2);
        ctx.fill();
      }

      // Raios do centro até onde o mouse passou.
      const agora = performance.now() / 1000;
      while (feixe.length && agora - feixe[0].t > RAIO_VIDA) feixe.shift();
      ctx.lineWidth = 1.5;
      for (const r of feixe) {
        const idade = agora - r.t;
        const ang = idade * RAIO_GIRO;
        const cos = Math.cos(ang), sin = Math.sin(ang);
        const p = Math.min(1, idade / RAIO_DISPARO);
        const estica = 1 - Math.pow(1 - p, 3);
        const vx = (r.dx * cos - r.dy * sin) * estica;
        const vy = (r.dx * sin + r.dy * cos) * estica;
        const alfa = 0.75 * Math.pow(1 - idade / RAIO_VIDA, 1.5);
        const g = ctx.createLinearGradient(c.x, c.y, c.x + vx, c.y + vy);
        g.addColorStop(0, cor(0, alfa));
        g.addColorStop(1, cor(1, alfa));
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(c.x + vx, c.y + vy);
        ctx.stroke();
      }
    }

    function redimensionar() {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (parado) desenhar(0);
    }

    function aoMover(e) {
      mouse = { x: e.clientX, y: e.clientY };
      if (!raios || parado) return;
      if (ultimo && Math.abs(mouse.x - ultimo.x) + Math.abs(mouse.y - ultimo.y) < RAIO_PASSO) return;
      const c = centro();
      feixe.push({ dx: mouse.x - c.x, dy: mouse.y - c.y, t: performance.now() / 1000 });
      if (feixe.length > RAIO_MAX) feixe.shift();
      ultimo = mouse;
    }

    function animar(agora) {
      const dt = Math.min(0.1, (agora - anterior) / 1000);
      anterior = agora;
      desenhar(dt);
      quadro = requestAnimationFrame(animar);
    }

    redimensionar();
    window.addEventListener('resize', redimensionar);
    window.addEventListener('pointermove', aoMover);
    if (!parado) quadro = requestAnimationFrame(animar);

    return () => {
      cancelAnimationFrame(quadro);
      window.removeEventListener('resize', redimensionar);
      window.removeEventListener('pointermove', aoMover);
    };
  }, [centroRef, cx, cy, raios]);

  return <canvas ref={canvasRef} className={`fundo ${className}`} aria-hidden="true" />;
}
