const params = new URLSearchParams(window.location.search);
const friendName = (params.get("para") || "").trim().slice(0, 40);
const creatorMode = params.get("crear") === "1";

const countdownScene = document.querySelector("#countdownScene");
const fireworksScene = document.querySelector("#fireworksScene");
const avatarScene = document.querySelector("#avatarScene");
const countNumber = document.querySelector("#countNumber");
const countStars = document.querySelector("#countStars");
const countdownKicker = document.querySelector("#countdownKicker");
const flash = document.querySelector("#flash");
const giftButton = document.querySelector("#giftButton");
const giftHint = document.querySelector("#giftHint");
const avatarWrap = document.querySelector("#avatarWrap");
const avatarImg = document.querySelector("#avatarImg");
const GIFT_SRC = "assets/avatar-regalo.webp";
const speech = document.querySelector("#speech");
const messageCard = document.querySelector("#messageCard");
const messageTitle = document.querySelector("#messageTitle");
const status = document.querySelector("#status");
const creator = document.querySelector("#creator");
const creatorStatus = document.querySelector("#creatorStatus");
const friendInput = document.querySelector("#friendName");
const beginButton = document.querySelector("#beginButton");

if (friendName) {
  countdownKicker.textContent = `${friendName}, Damian tiene algo para ti`;
  speech.textContent = `${friendName}, esto es para ti`;
  messageTitle.textContent = `${friendName}, sobrevivimos al 2026`;
  document.title = `Un detalle para ${friendName}`;
}

function showScene(scene) {
  [countdownScene, fireworksScene, avatarScene].forEach((item) => {
    const active = item === scene;
    item.classList.toggle("active", active);
    item.setAttribute("aria-hidden", String(!active));
  });
}

/* ---------- 1. Cuenta regresiva 10 → 0 ---------- */
const STEP_MS = 820;
let countdownTimer = null;
let sequenceStarted = false;

const countStarEls = [];
for (let i = 0; i < 10; i += 1) {
  const star = document.createElement("span");
  star.textContent = "✦";
  countStars.appendChild(star);
  countStarEls.push(star);
}
function renderCountStars(value) {
  countStarEls.forEach((star, i) => {
    star.classList.toggle("lit", i < value);
    star.classList.toggle("next", i === value - 1);
  });
}

function startCountdown() {
  if (sequenceStarted) return;
  sequenceStarted = true;
  creator.hidden = true;
  if (beginButton) beginButton.hidden = true;
  showScene(countdownScene);

  let value = 10;

  const render = () => {
    countNumber.textContent = value;
    countNumber.classList.toggle("final", value <= 3);
    countdownScene.classList.toggle("shake", value <= 3);
    countNumber.classList.remove("pop");
    void countNumber.offsetWidth;
    countNumber.classList.add("pop");
    renderCountStars(value);
    tick(value <= 3);
    burstAmbient(value <= 3 ? 34 : 16, value <= 3 ? 0.5 : 0.28);

    if (value === 0) {
      window.clearInterval(countdownTimer);
      window.setTimeout(celebrate, 620);
      return;
    }
    value -= 1;
  };

  render();
  countdownTimer = window.setInterval(render, STEP_MS);
}

if (creatorMode) {
  creator.hidden = false;
  document.querySelector("#startButton").addEventListener("click", startCountdown);
}
// La cuenta arranca al final del archivo, cuando el canvas y el sonido
// ya están definidos; arrancarla aquí tronaba y se quedaba en el 10.

/* ---------- 2. Fuegos que forman “¡Feliz Año Nuevo!” ---------- */
let textParticles = [];
let textPhase = "idle"; // idle | forming | holding | dispersing
let textStartedAt = 0;
let textSparkleTimer = null;

function celebrate() {
  showScene(fireworksScene);
  playFinale();
  flash.classList.remove("go");
  void flash.offsetWidth;
  flash.classList.add("go");
  boom();
  chime();

  buildTextParticles();
  textPhase = "forming";
  textStartedAt = performance.now();

  for (let i = 0; i < 7; i += 1) {
    window.setTimeout(() => launchFirework(), i * 260);
  }

  textSparkleTimer = window.setInterval(() => {
    burst(
      window.innerWidth * (0.16 + Math.random() * 0.68),
      window.innerHeight * (0.16 + Math.random() * 0.48),
      26, 3.6,
    );
  }, 780);
  window.setTimeout(() => { textPhase = "holding"; }, 2100);
  window.setTimeout(disperseText, 5600);
}

function buildTextParticles() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  const off = document.createElement("canvas");
  const scale = Math.min(1, width / 980);
  off.width = Math.ceil(980 * scale);
  off.height = Math.ceil(570 * scale);
  const octx = off.getContext("2d");
  octx.fillStyle = "#fff";
  octx.textAlign = "center";
  octx.textBaseline = "middle";
  octx.font = `700 ${Math.floor(122 * scale)}px Georgia, 'Times New Roman', serif`;
  octx.fillText("¡Feliz", off.width / 2, off.height * 0.17);
  octx.fillText("Año Nuevo", off.width / 2, off.height * 0.45);
  octx.font = `700 ${Math.floor(172 * scale)}px Georgia, 'Times New Roman', serif`;
  octx.fillText("2027!", off.width / 2, off.height * 0.79);

  const data = octx.getImageData(0, 0, off.width, off.height).data;
  const step = width < 560 ? 4 : 6;
  const points = [];
  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      if (data[(y * off.width + x) * 4 + 3] > 140) points.push([x, y]);
    }
  }

  // Limitar partículas sin perder la forma del texto
  const maxParticles = width < 560 ? 850 : 1150;
  const stride = Math.max(1, Math.ceil(points.length / maxParticles));
  const selected = points.filter((_, i) => i % stride === 0);

  const originX = width / 2 - off.width / 2;
  const originY = height * 0.42 - off.height / 2;
  const burstCenters = Array.from({ length: 7 }, () => ({
    x: width * (0.14 + Math.random() * 0.72),
    y: height * (0.18 + Math.random() * 0.42),
  }));
  const palette = ["#ffe3a3", "#f0c46c", "#fff6da", "#ffb3ab", "#8fd0ff", "#9be7c4"];

  textParticles = selected.map(([x, y], i) => {
    const center = burstCenters[i % burstCenters.length];
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.2 + Math.random() * 6.5;
    return {
      x: center.x,
      y: center.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 1.4,
      tx: originX + x,
      ty: originY + y,
      r: 1.25 + Math.random() * 1.9,
      color: palette[Math.floor(Math.random() * palette.length)],
      delay: Math.random() * 520,
      twinkle: Math.random() * Math.PI * 2,
      alpha: 1,
    };
  });
}

function disperseText() {
  textPhase = "dispersing";
  window.clearInterval(textSparkleTimer);
  for (const p of textParticles) {
    p.vx = (Math.random() - 0.5) * 3.4;
    p.vy = -1.2 - Math.random() * 2.8;
  }
  launchFirework();
  window.setTimeout(() => launchFirework(), 280);
  window.setTimeout(showAvatar, 950);
}

/* ---------- 3. Avatar que entrega el regalo ---------- */
let giftOpened = false;

let giftRevealed = false;

function showAvatar() {
  showScene(avatarScene);
  avatarScene.classList.add("walking");
  window.setTimeout(revealGift, 2450);
  burst(window.innerWidth * 0.5, window.innerHeight * 0.86, 70, 5.2);
  window.setTimeout(() => burst(window.innerWidth * 0.3, window.innerHeight * 0.8, 44, 4.4), 320);
  window.setTimeout(() => burst(window.innerWidth * 0.7, window.innerHeight * 0.8, 44, 4.4), 560);
  for (let i = 0; i < 4; i += 1) {
    window.setTimeout(() => launchFirework(true), i * 420);
  }
}

function revealGift() {
  if (giftRevealed) return;
  giftRevealed = true;
  avatarScene.classList.remove("walking");
  avatarScene.classList.add("gift-out");
  avatarImg.src = GIFT_SRC;
  avatarImg.alt = "Avatar de Damian entregando un regalo rojo con listón dorado";
  avatarWrap.classList.add("gift-reveal");
  giftButton.disabled = false;
  pop();
  const rect = giftButton.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 80, 6);
}

giftButton.addEventListener("click", () => {
  if (giftOpened || !giftRevealed) return;
  giftOpened = true;
  giftButton.classList.add("opened");
  giftHint.classList.add("done");
  avatarWrap.classList.add("delivered");
  speech.textContent = "¡Feliz Año Nuevo 2027!";
  avatarWrap.classList.add("celebrating");
  pop();
  chime();

  const rect = giftButton.getBoundingClientRect();
  burst(rect.left + rect.width / 2, rect.top + rect.height / 2, 150, 8.5);
  window.setTimeout(() => launchFirework(true), 260);
  window.setTimeout(() => launchFirework(true), 620);
  confettiRain();

  window.setTimeout(() => {
    avatarScene.classList.add("message-open");
    messageCard.hidden = false;
    messageCard.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, 480);
});

document.querySelector("#restartButton").addEventListener("click", () => {
  window.location.reload();
});

creator.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = friendInput.value.trim().slice(0, 40);
  if (!name) {
    creatorStatus.textContent = "Escribe un nombre primero.";
    return;
  }
  const url = new URL(window.location.href);
  url.searchParams.set("para", name);
  url.searchParams.delete("crear");
  try {
    await navigator.clipboard.writeText(url.toString());
    creatorStatus.textContent = `Enlace para ${name} copiado.`;
  } catch {
    creatorStatus.textContent = url.toString();
  }
});

/* ---------- Cielo: estrellas, nieve y fuegos ---------- */
const starsWrap = document.querySelector("#stars");
for (let i = 0; i < 170; i += 1) {
  const star = document.createElement("span");
  const size = Math.random() * 2.2 + 0.7;
  star.style.width = `${size}px`;
  star.style.height = `${size}px`;
  star.style.left = `${Math.random() * 100}%`;
  star.style.top = `${Math.random() * 88}%`;
  star.style.setProperty("--twinkle", `${2 + Math.random() * 4}s`);
  star.style.animationDelay = `${Math.random() * 4}s`;
  starsWrap.appendChild(star);
}

const canvas = document.querySelector("#sky");
const ctx = canvas.getContext("2d");
let snow = [];
let sparks = [];
let meteors = [];
const sparkPalette = ["#f0c46c", "#ffe3a3", "#e5484d", "#35b57f", "#8fd0ff", "#ffffff", "#c4a7ff"];

function resizeCanvas() {
  canvas.width = window.innerWidth * devicePixelRatio;
  canvas.height = window.innerHeight * devicePixelRatio;
  ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  snow = Array.from({ length: Math.min(90, Math.floor(window.innerWidth / 14)) }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    r: Math.random() * 1.9 + 0.5,
    speed: Math.random() * 0.55 + 0.2,
    phase: Math.random() * Math.PI * 2,
  }));
}

function burst(x, y, count = 90, power = 7.5) {
  for (let i = 0; i < count; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * power + 1.2;
    sparks.push({
      x, y,
      vx: Math.cos(angle) * velocity,
      vy: Math.sin(angle) * velocity - 0.8,
      r: Math.random() * 2.5 + 1,
      color: sparkPalette[Math.floor(Math.random() * sparkPalette.length)],
      life: 65 + Math.random() * 55,
      maxLife: 120,
    });
  }
}

function launchFirework(high = false) {
  burst(
    window.innerWidth * (0.12 + Math.random() * 0.76),
    window.innerHeight * (high ? 0.1 + Math.random() * 0.24 : 0.14 + Math.random() * 0.4),
    105,
    8.2,
  );
}

function burstAmbient(count, heightRatio) {
  burst(
    window.innerWidth * (0.2 + Math.random() * 0.6),
    window.innerHeight * heightRatio,
    count,
    3.2,
  );
}

function drawSky(time = 0) {
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

  ctx.fillStyle = "rgba(255,255,255,0.66)";
  for (const flake of snow) {
    ctx.beginPath();
    ctx.arc(flake.x + Math.sin(time / 950 + flake.phase) * 7, flake.y, flake.r, 0, Math.PI * 2);
    ctx.fill();
    flake.y += flake.speed;
    if (flake.y > window.innerHeight + 6) {
      flake.y = -6;
      flake.x = Math.random() * window.innerWidth;
    }
  }

  // Partículas que forman el texto
  if (textPhase !== "idle") {
    const elapsed = time - textStartedAt;
    for (const p of textParticles) {
      if (textPhase === "forming" && elapsed > p.delay) {
        const pull = Math.min(0.075, 0.018 + (elapsed - p.delay) / 26000);
        p.vx += (p.tx - p.x) * pull;
        p.vy += (p.ty - p.y) * pull;
        p.vx *= 0.82;
        p.vy *= 0.82;
      } else if (textPhase === "holding") {
        const waveY = p.ty + Math.sin(time / 430 + p.tx / 58) * 4.5;
        p.x += (p.tx - p.x) * 0.16;
        p.y += (waveY - p.y) * 0.16;
        p.vx = 0;
        p.vy = 0;
      } else if (textPhase === "dispersing") {
        p.vy -= 0.018;
        p.alpha = Math.max(0, p.alpha - 0.016);
      }
      const prevX = p.x;
      const prevY = p.y;
      p.x += p.vx;
      p.y += p.vy;

      // Estela de luz detrás de cada partícula
      ctx.globalAlpha = p.alpha * 0.32;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.r * 1.15;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(prevX - p.vx * 2.4, prevY - p.vy * 2.4);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();

      const twinkle = 0.72 + Math.sin(time / 180 + p.twinkle) * 0.28;
      ctx.globalAlpha = p.alpha * twinkle;
      ctx.fillStyle = p.color;
      ctx.shadowColor = p.color;
      ctx.shadowBlur = 13;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    if (textPhase === "dispersing" && textParticles.every((p) => p.alpha <= 0)) {
      textPhase = "idle";
      textParticles = [];
    }
  }

  sparks = sparks.filter((p) => p.life > 0);
  for (const p of sparks) {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += p.rain ? 0.012 : 0.052;
    p.vx *= 0.988;
    if (p.rain) p.x += Math.sin(time / 320 + p.y / 26) * 0.7;
    p.life -= 1;
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.shadowBlur = 0;
  drawMeteors();
  requestAnimationFrame(drawSky);
}

resizeCanvas();
drawSky();
window.addEventListener("resize", resizeCanvas);

/* ---------- Sonido generado, sin archivos ---------- */
const soundButton = document.querySelector("#soundButton");
const soundLabel = document.querySelector("#soundLabel");
let audioCtx = null;
let soundOn = true;
const finaleAudio = new Audio("assets/sonido.mp3");
finaleAudio.preload = "auto";
finaleAudio.volume = 0.9;
let finalePlayed = false;
let finalePending = false;

function playFinale() {
  if (!soundOn || finalePlayed) return;
  finalePlayed = true;
  finalePending = false;
  finaleAudio.currentTime = 0;
  const attempt = finaleAudio.play();
  if (attempt && attempt.catch) {
    attempt.catch(() => { finalePlayed = false; finalePending = true; });
  }
}

// Los navegadores bloquean el audio sin un toque previo: el primer toque
// en cualquier parte desbloquea el sonido y, si ya tocaba, lo reproduce.
let audioUnlocked = false;
function unlockAudio() {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  if (audioUnlocked) return;
  audioUnlocked = true;
  finaleAudio.muted = true;
  const prime = finaleAudio.play();
  if (prime && prime.then) {
    prime.then(() => {
      finaleAudio.pause();
      finaleAudio.currentTime = 0;
      finaleAudio.muted = false;
    }).catch(() => { finaleAudio.muted = false; audioUnlocked = false; });
  } else {
    finaleAudio.muted = false;
  }
}
document.addEventListener("pointerdown", () => {
  unlockAudio();
  if (finalePending) playFinale();
});

soundButton.addEventListener("click", () => {
  if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
  if (audioCtx.state === "suspended") audioCtx.resume();
  soundOn = !soundOn;
  if (!soundOn) finaleAudio.pause();
  else if (finalePending) playFinale();
  soundButton.setAttribute("aria-pressed", String(soundOn));
  soundLabel.textContent = soundOn ? "Sonido encendido" : "Sonido apagado";
  if (soundOn) tick(false);
});

function tone(frequency, duration = 0.16, volume = 0.06, type = "sine", delay = 0) {
  if (!soundOn || !audioCtx) return;
  const start = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = type;
  osc.frequency.value = frequency;
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

function tick(final) {
  tone(final ? 880 : 620, 0.14, 0.045, "sine");
}

function pop() {
  tone(520, 0.18, 0.07, "triangle");
  tone(780, 0.22, 0.06, "triangle", 0.07);
}

function chime() {
  [523.25, 659.25, 783.99, 1046.5].forEach((note, i) => {
    tone(note, 0.85, 0.05, "sine", i * 0.13);
  });
}

function boom() {
  if (!soundOn || !audioCtx) return;
  const duration = 0.75;
  const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * duration, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.4);
  }
  const source = audioCtx.createBufferSource();
  const filter = audioCtx.createBiquadFilter();
  const gain = audioCtx.createGain();
  source.buffer = buffer;
  filter.type = "lowpass";
  filter.frequency.value = 420;
  gain.gain.value = 0.32;
  source.connect(filter).connect(gain).connect(audioCtx.destination);
  source.start();
}

/* Estrellas fugaces cruzando el cielo */
window.setInterval(() => {
  if (Math.random() < 0.35) return;
  meteors.push({
    x: window.innerWidth * (0.25 + Math.random() * 0.7),
    y: window.innerHeight * Math.random() * 0.3,
    vx: -(7 + Math.random() * 5),
    vy: 4.2 + Math.random() * 2.4,
    life: 46,
  });
}, 2400);

function drawMeteors() {
  meteors = meteors.filter((m) => m.life > 0);
  for (const m of meteors) {
    m.x += m.vx;
    m.y += m.vy;
    m.life -= 1;
    const gradient = ctx.createLinearGradient(m.x, m.y, m.x - m.vx * 13, m.y - m.vy * 13);
    gradient.addColorStop(0, "rgba(255,246,218,0.95)");
    gradient.addColorStop(1, "rgba(255,246,218,0)");
    ctx.strokeStyle = gradient;
    ctx.lineWidth = 2.4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(m.x, m.y);
    ctx.lineTo(m.x - m.vx * 13, m.y - m.vy * 13);
    ctx.stroke();
  }
}

/* Lluvia de confeti que cae despacio */
function confettiRain() {
  for (let wave = 0; wave < 5; wave += 1) {
    window.setTimeout(() => {
      for (let i = 0; i < 42; i += 1) {
        sparks.push({
          x: Math.random() * window.innerWidth,
          y: -12 - Math.random() * 60,
          vx: (Math.random() - 0.5) * 1.6,
          vy: 1.1 + Math.random() * 1.7,
          r: Math.random() * 2.6 + 1.4,
          color: sparkPalette[Math.floor(Math.random() * sparkPalette.length)],
          life: 190 + Math.random() * 90,
          maxLife: 280,
          rain: true,
        });
      }
    }, wave * 420);
  }
}

/* Parallax con el dedo o el mouse */
window.addEventListener("pointermove", (event) => {
  const px = (event.clientX / window.innerWidth - 0.5) * 16;
  const py = (event.clientY / window.innerHeight - 0.5) * 11;
  document.body.style.setProperty("--px", `${px.toFixed(1)}px`);
  document.body.style.setProperty("--py", `${py.toFixed(1)}px`);
}, { passive: true });

/* Arranque: se espera el toque en Empezar para desbloquear el sonido;
   sin ese toque el navegador bloquea el audio al terminar la cuenta. */
if (creatorMode) {
  if (beginButton) beginButton.hidden = true;
  document.querySelector("#startButton").addEventListener("click", unlockAudio);
} else if (beginButton) {
  beginButton.addEventListener("click", () => {
    unlockAudio();
    startCountdown();
  });
} else {
  startCountdown();
}
