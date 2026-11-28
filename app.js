/**
 * ARISE — Solo Leveling Voice-First Gym System
 * Dynamic Canvas Mana Engine, Click/Hover FX, Parallax & Voice Coaching.
 */

// ---------------------------------------------------------------------------
// 1. PERSISTENT HUNTER STATE
// ---------------------------------------------------------------------------
const DEFAULT_STATE = {
  name: 'AARAV',
  job: 'Shadow Monarch',
  theme: 'cyan',
  level: 11,
  xp: 420,
  xpToNext: 500,
  streak: 14,
  elixirs: 1,
  stats: { str: 24, agi: 15, vit: 31, int: 18, per: 12 },
  dailyQuests: { pushups: false, squats: false, burpees: false, run: false },
  dailyClaimed: false,
  guildReps: 1840,
  extractedCount: 3,
};

function loadState() {
  try {
    const raw = localStorage.getItem('arise_hunter_state_v2');
    if (!raw) return structuredClone(DEFAULT_STATE);
    return { ...structuredClone(DEFAULT_STATE), ...JSON.parse(raw) };
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

let hunter = loadState();
let voiceEnabled = true;
let motionPaused = false;
const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function saveState() {
  try {
    localStorage.setItem('arise_hunter_state_v2', JSON.stringify(hunter));
  } catch {
    // Ignore storage quota errors
  }
}

function getRankInfo(level) {
  if (level >= 50) return { rank: 'S', title: 'Shadow Monarch' };
  if (level >= 35) return { rank: 'A', title: 'National Hunter' };
  if (level >= 22) return { rank: 'B', title: 'Dungeon Conqueror' };
  if (level >= 15) return { rank: 'C', title: 'Iron Fighter' };
  if (level >= 8) return { rank: 'D', title: 'Awakened' };
  return { rank: 'E', title: 'Weakest Hunter' };
}

// ---------------------------------------------------------------------------
// 2. FLOATING SYSTEM TOASTS & "ARISE" SHADOW EXTRACTION OVERLAY
// ---------------------------------------------------------------------------
const toastRegion = document.getElementById('system-toast-region');
const ariseOverlay = document.getElementById('arise-overlay');

function showSystemToast(title, detail) {
  const toast = document.createElement('div');
  toast.className = 'system-toast';
  const strong = document.createElement('strong');
  strong.textContent = `[!] ${title}: `;
  const span = document.createElement('span');
  span.textContent = detail;
  toast.append(strong, span);
  toastRegion.append(toast);
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 320);
  }, 3200);
}

let ariseTimeoutId = null;
function triggerAriseSequence(subText = '起來 • MANA RESONANCE SYNCHRONIZED') {
  playSystemChime('arise');
  const subEl = ariseOverlay.querySelector('.arise-sub');
  if (subEl) subEl.textContent = subText;
  ariseOverlay.classList.add('is-active');
  clearTimeout(ariseTimeoutId);
  ariseTimeoutId = setTimeout(() => {
    ariseOverlay.classList.remove('is-active');
  }, 1450);
}

function addXp(amount, statKey = null, statBoost = 1) {
  hunter.xp += amount;
  if (statKey && hunter.stats[statKey] !== undefined) {
    hunter.stats[statKey] = Math.min(100, hunter.stats[statKey] + statBoost);
  }
  let leveledUp = false;
  while (hunter.xp >= hunter.xpToNext) {
    hunter.xp -= hunter.xpToNext;
    hunter.level += 1;
    hunter.xpToNext = Math.round(hunter.xpToNext * 1.15);
    leveledUp = true;
  }
  saveState();
  renderHunterStatus();
  if (leveledUp) {
    playSystemChime('levelup');
    const info = getRankInfo(hunter.level);
    showSystemToast('LEVEL UP', `Level ${hunter.level} reached (${info.rank}-Rank: ${info.title})`);
    appendMessage('system', `LEVEL UP! Level ${hunter.level} achieved (${info.rank}-Rank: ${info.title}). Keep pushing, Hunter.`);
  } else {
    playSystemChime('ping');
  }
}

// ---------------------------------------------------------------------------
// 3. DYNAMIC MANA PARTICLE CANVAS BACKGROUND
// ---------------------------------------------------------------------------
const manaCanvas = document.getElementById('mana-canvas');
const manaCtx = manaCanvas.getContext('2d');
let particles = [];
let pointerPos = { x: -999, y: -999 };
let canvasRafId = null;

function resizeCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  manaCanvas.width = Math.floor(window.innerWidth * dpr);
  manaCanvas.height = Math.floor(window.innerHeight * dpr);
  manaCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function createParticle() {
  const isShadow = Math.random() < 0.48;
  return {
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - 0.5) * 0.35,
    vy: -(0.3 + Math.random() * 0.85),
    size: 1.2 + Math.random() * 2.4,
    alpha: 0.25 + Math.random() * 0.55,
    isShadow,
  };
}

function initParticles() {
  const count = Math.min(72, Math.max(28, Math.floor(window.innerWidth / 22)));
  particles = Array.from({ length: count }, createParticle);
}

function getThemeColors() {
  if (hunter.theme === 'crimson') return { primary: '251, 113, 133', shadow: '220, 38, 38' };
  if (hunter.theme === 'violet') return { primary: '192, 132, 252', shadow: '124, 58, 237' };
  return { primary: '0, 229, 255', shadow: '157, 78, 221' };
}

function drawManaFrame() {
  manaCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  const palette = getThemeColors();

  for (const p of particles) {
    // Subtle magnetic drift toward cursor
    const dx = pointerPos.x - p.x;
    const dy = pointerPos.y - p.y;
    const distSq = dx * dx + dy * dy;
    if (distSq < 28000 && distSq > 4) {
      p.x += dx * 0.008;
      p.y += dy * 0.008;
    }

    p.x += p.vx;
    p.y += p.vy;

    if (p.y < -12) {
      p.y = window.innerHeight + 10;
      p.x = Math.random() * window.innerWidth;
    }
    if (p.x < -10) p.x = window.innerWidth + 8;
    if (p.x > window.innerWidth + 10) p.x = -8;

    const rgb = p.isShadow ? palette.shadow : palette.primary;
    manaCtx.beginPath();
    manaCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    manaCtx.fillStyle = `rgba(${rgb}, ${p.alpha})`;
    manaCtx.shadowBlur = 10;
    manaCtx.shadowColor = `rgba(${rgb}, 0.7)`;
    manaCtx.fill();
  }
  manaCtx.shadowBlur = 0;

  if (!motionPaused && !prefersReducedMotion()) {
    canvasRafId = requestAnimationFrame(drawManaFrame);
  } else {
    canvasRafId = null;
  }
}

function startManaCanvas() {
  resizeCanvas();
  initParticles();
  if (!motionPaused && !prefersReducedMotion() && !canvasRafId) {
    drawManaFrame();
  } else {
    drawManaFrame();
  }
}

window.addEventListener('resize', () => {
  resizeCanvas();
  initParticles();
});

window.addEventListener('pointermove', (e) => {
  pointerPos.x = e.clientX;
  pointerPos.y = e.clientY;
}, { passive: true });

// ---------------------------------------------------------------------------
// 4. CLICK SHOCKWAVE / SHADOW SLASH FX & 3D CARD TILT
// ---------------------------------------------------------------------------
const fxLayer = document.getElementById('fx-layer');

function spawnClickBurst(x, y) {
  if (motionPaused || prefersReducedMotion()) return;
  const ring = document.createElement('span');
  ring.className = 'click-ring';
  ring.style.left = `${x}px`;
  ring.style.top = `${y}px`;
  fxLayer.append(ring);

  const sparks = [];
  for (let i = 0; i < 6; i++) {
    const spark = document.createElement('span');
    spark.className = 'click-spark';
    spark.style.left = `${x}px`;
    spark.style.top = `${y}px`;
    spark.style.setProperty('--ang', `${i * 60 + Math.random() * 20}deg`);
    fxLayer.append(spark);
    sparks.push(spark);
  }

  setTimeout(() => {
    ring.remove();
    sparks.forEach((s) => s.remove());
  }, 550);
}

document.addEventListener('pointerdown', (e) => {
  const interactive = e.target.closest('button, a.btn, .skill-card, .meal-btn, .cmd-chip, .quest-item');
  if (interactive) {
    spawnClickBurst(e.clientX, e.clientY);
  }
});

if (matchMedia('(pointer: fine)').matches) {
  document.querySelectorAll('.tilt-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      if (motionPaused || prefersReducedMotion()) return;
      const r = card.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      card.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
      card.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
      const rx = ((0.5 - py) * 7).toFixed(2);
      const ry = ((px - 0.5) * 8).toFixed(2);
      card.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

// ---------------------------------------------------------------------------
// 5. SCROLL DEPTH TRACKER & FALLBACKS (PROGRESS BAR, PARALLAX, REVEALS)
// ---------------------------------------------------------------------------
const depthTag = document.getElementById('gate-depth-tag');
const manaProgressEl = document.getElementById('mana-scroll-progress');
const runeParallaxLayer = document.querySelector('.parallax-layer--runes');
const supportsScrollTimeline = CSS.supports('animation-timeline', 'scroll()');
const supportsViewTimeline = CSS.supports('(animation-timeline: view()) and (animation-range: entry)');

function updateScrollHud() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));

  if (ratio < 0.22) depthTag.textContent = 'GATE DEPTH: E-RANK SURFACE';
  else if (ratio < 0.5) depthTag.textContent = 'GATE DEPTH: C-RANK DEMON CASTLE';
  else if (ratio < 0.78) depthTag.textContent = 'GATE DEPTH: B-RANK RED GATE';
  else depthTag.textContent = 'GATE DEPTH: SHADOW MONARCH THRONE';

  if (!supportsScrollTimeline) {
    manaProgressEl.style.transform = `scaleX(${ratio})`;
  }
  if (!supportsViewTimeline && !motionPaused && !prefersReducedMotion() && runeParallaxLayer) {
    runeParallaxLayer.style.transform = `translateY(${Math.round(ratio * 130)}px)`;
  }
}

window.addEventListener('scroll', updateScrollHud, { passive: true });
updateScrollHud();

if (!supportsViewTimeline && !prefersReducedMotion()) {
  const revealEls = document.querySelectorAll('.reveal-on-scroll');
  const observer = new IntersectionObserver((entries, obs) => {
    for (const entry of entries) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        obs.unobserve(entry.target);
      }
    }
  }, { threshold: 0.12 });

  revealEls.forEach((el) => {
    el.classList.add('io-pending');
    observer.observe(el);
  });
}

// ---------------------------------------------------------------------------
// 6. AUDIO CHIMES & TEXT-TO-SPEECH (SYSTEM VOICE)
// ---------------------------------------------------------------------------
let audioCtx = null;

function playSystemChime(type = 'ping') {
  if (!voiceEnabled) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);

    if (type === 'arise') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.75);
      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.start(now);
      osc.stop(now + 0.85);
    } else if (type === 'levelup') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.28);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
      osc.start(now);
      osc.stop(now + 0.45);
    } else if (type === 'danger') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.linearRampToValueAtTime(140, now + 0.35);
      gain.gain.setValueAtTime(0.09, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      osc.start(now);
      osc.stop(now + 0.38);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(740, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.12);
      gain.gain.setValueAtTime(0.07, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    }
  } catch {
    // AudioContext may be blocked prior to gesture
  }
}

const waveformStage = document.getElementById('waveform-stage');
const voiceStatusBadge = document.getElementById('voice-status-badge');
const waveformCaption = document.getElementById('waveform-caption');

function speakAsSystem(text) {
  if (!voiceEnabled || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const cleanText = text.replace(/<[^>]+>/g, '');
    const utter = new SpeechSynthesisUtterance(cleanText);
    utter.lang = 'en-IN';
    utter.pitch = 0.78;
    utter.rate = 0.96;

    const voices = window.speechSynthesis.getVoices();
    const indianOrDeep = voices.find((v) => v.lang.includes('IN')) || voices.find((v) => v.lang.startsWith('en'));
    if (indianOrDeep) utter.voice = indianOrDeep;

    utter.onstart = () => {
      waveformStage.dataset.state = 'speaking';
      voiceStatusBadge.textContent = 'SPEAKING';
      waveformCaption.textContent = 'System transmitting voice guidance...';
    };
    utter.onend = () => {
      waveformStage.dataset.state = 'idle';
      voiceStatusBadge.textContent = 'STANDBY';
      waveformCaption.textContent = 'Put on earbuds or tap a Hinglish voice command';
    };
    window.speechSynthesis.speak(utter);
  } catch {
    // Graceful fallback if TTS unavailable
  }
}

// ---------------------------------------------------------------------------
// 7. VOICE CONSOLE & HINGLISH SYSTEM BRAIN
// ---------------------------------------------------------------------------
const transcriptLog = document.getElementById('transcript-log');
const voiceForm = document.getElementById('voice-text-form');
const voiceInput = document.getElementById('voice-command-input');
const micBtn = document.getElementById('mic-listen-btn');

function appendMessage(speaker, text) {
  const wrap = document.createElement('div');
  wrap.className = `msg ${speaker === 'system' ? 'msg-system' : 'msg-hunter'}`;
  const tag = document.createElement('span');
  tag.className = 'msg-speaker';
  tag.textContent = speaker === 'system' ? 'SYSTEM' : 'HUNTER';
  const body = document.createElement('p');
  body.textContent = text;
  wrap.append(tag, body);
  transcriptLog.append(wrap);
  transcriptLog.scrollTop = transcriptLog.scrollHeight;
}

function handleHunterCommand(rawText) {
  const input = rawText.trim();
  if (!input) return;
  appendMessage('hunter', input);
  const lower = input.toLowerCase();
  const { rank } = getRankInfo(hunter.level);

  let reply = '';
  const setMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:kg|kilo).*?(\d+)\s*rep/i) || lower.match(/(\d+)\s*rep.*?(\d+(?:\.\d+)?)\s*(?:kg|kilo)/i);

  if (lower.includes('arise') || lower.includes('start') || lower.includes('hello')) {
    reply = `Welcome back, Hunter ${hunter.name}. Level ${hunter.level}, ${rank}-Rank. Streak: ${hunter.streak} days. Aaj Pull Day scheduled hai: Barbell Deadlift 4 sets, 6-8 reps. Arise.`;
    addXp(15, 'per', 1);
  } else if (setMatch || lower.includes('done') || lower.includes('complete')) {
    const nums = lower.match(/\d+(?:\.\d+)?/g) || [];
    const weight = nums[0] || '85';
    const reps = nums[1] || '6';
    addXp(35, 'str', 1);
    showSystemToast('SET LOGGED', `${weight} kg × ${reps} reps (+35 XP, STR +1)`);
    reply = `Set logged: ${weight} kg × ${reps} reps. Progressive overload detected. +35 XP, Strength +1. 90 seconds rest le, phir next set. Rukna mat.`;
  } else if (lower.includes('pain') || lower.includes('dard') || lower.includes('back') || lower.includes('hurt')) {
    addXp(15, 'per', 1);
    reply = 'Ruk, Hunter. Heavy deadlift abhi rok. Hip hinge check kar — hips peeche push kar, spine neutral rakh. Aaj lighter Romanian Deadlift par switch kar. Injury se zyada gains kuch nahi rokta.';
  } else if (lower.includes('khaa') || lower.includes('eat') || lower.includes('diet') || lower.includes('protein')) {
    addXp(25, 'int', 1);
    reply = 'Post-workout Nutrition Quest: 40g protein target. Options — 6 ande ka omelette + 2 roti, ya 150g paneer bhurji + dal, ya sasta option: soya chunks + chhach. Intelligence +1.';
  } else if (lower.includes('shadow') || lower.includes('army') || lower.includes('friend')) {
    reply = `Shadow Army: ${hunter.extractedCount}/5 Soldiers active. Igris-Rahul (C-Rank, 42-day streak), Tank-Priya (D-Rank, 12-day streak), Iron-Amit (E-Rank). Guild Raid boss Vulcan waiting.`;
  } else if (lower.includes('penalty')) {
    reply = 'Penalty Zone Warning: Agar 24 ghante mein Daily Quest skip kiya, toh Vitality -3, streak 0, aur kal ka quest 1.5x ho jaayega.';
    playSystemChime('danger');
  } else {
    addXp(10);
    reply = `Command noted, Hunter: "${input}". Focus banaye rakh. Next set ke liye ready ho aur complete hote hi weight aur reps bol.`;
  }

  setTimeout(() => {
    appendMessage('system', reply);
    speakAsSystem(reply);
  }, 220);
}

voiceForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (e.isComposing) return;
  const val = voiceInput.value;
  voiceInput.value = '';
  handleHunterCommand(val);
});

document.querySelectorAll('.cmd-chip').forEach((chip) => {
  chip.addEventListener('click', () => {
    handleHunterCommand(chip.dataset.cmd || chip.textContent);
  });
});

document.getElementById('hero-arise-btn').addEventListener('click', () => {
  triggerAriseSequence('起來 • PLAYER AWAKENING CONFIRMED');
  handleHunterCommand('System, arise');
});

// Web Speech API Microphone Support
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();
  recognition.lang = 'en-IN';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onstart = () => {
    isListening = true;
    micBtn.classList.add('is-listening');
    waveformStage.dataset.state = 'listening';
    voiceStatusBadge.textContent = 'LISTENING';
    waveformCaption.textContent = 'Listening in Hinglish... speak your set or question';
  };

  recognition.onresult = (event) => {
    const transcript = event.results[0]?.[0]?.transcript;
    if (transcript) handleHunterCommand(transcript);
  };

  recognition.onerror = () => {
    isListening = false;
    micBtn.classList.remove('is-listening');
    waveformStage.dataset.state = 'idle';
    voiceStatusBadge.textContent = 'STANDBY';
    waveformCaption.textContent = 'Mic unavailable or blocked — tap a command chip or type below';
  };

  recognition.onend = () => {
    isListening = false;
    micBtn.classList.remove('is-listening');
    if (waveformStage.dataset.state === 'listening') {
      waveformStage.dataset.state = 'idle';
      voiceStatusBadge.textContent = 'STANDBY';
      waveformCaption.textContent = 'Put on earbuds or tap a Hinglish voice command';
    }
  };
}

micBtn.addEventListener('click', () => {
  if (!recognition) {
    appendMessage('system', 'Browser microphone recognition is unsupported here. Tap any Hinglish command pill or type below.');
    return;
  }
  if (isListening) recognition.stop();
  else {
    try { recognition.start(); } catch { recognition.stop(); }
  }
});

// ---------------------------------------------------------------------------
// 8. HEADER MOTION & VOICE TOGGLES
// ---------------------------------------------------------------------------
const motionBtn = document.getElementById('motion-toggle-btn');
motionBtn.addEventListener('click', () => {
  motionPaused = !motionPaused;
  document.body.classList.toggle('motion-paused', motionPaused);
  motionBtn.setAttribute('aria-pressed', String(motionPaused));
  if (!motionPaused && !prefersReducedMotion() && !canvasRafId) {
    drawManaFrame();
  }
});

const audioBtn = document.getElementById('audio-toggle-btn');
audioBtn.addEventListener('click', () => {
  voiceEnabled = !voiceEnabled;
  audioBtn.setAttribute('aria-pressed', String(voiceEnabled));
  if (!voiceEnabled && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
});

// ---------------------------------------------------------------------------
// 9. STATUS WINDOW, JOB CLASS SWITCHER, SKILLS & DAILY QUEST
// ---------------------------------------------------------------------------
function applyTheme(theme) {
  hunter.theme = theme;
  document.body.setAttribute('data-monarch-theme', theme);
}

function renderHunterStatus() {
  const { rank, title } = getRankInfo(hunter.level);
  applyTheme(hunter.theme || 'cyan');

  document.getElementById('hunter-rank-letter').textContent = rank;
  document.getElementById('hunter-name-display').textContent = `${hunter.name} (HUNTER)`;
  document.getElementById('hunter-job-display').textContent = hunter.job;
  document.getElementById('hunter-title-display').textContent = title;
  document.getElementById('hunter-level-display').textContent = String(hunter.level);
  document.getElementById('hunter-rank-pill').textContent = `${rank}-RANK`;

  // Sync 3D Hunter License Card
  document.getElementById('license-rank-badge').textContent = rank;
  document.getElementById('license-card-name').textContent = hunter.name;
  document.getElementById('license-card-meta').textContent = `CLASS: ${hunter.job.toUpperCase()} • LV.${hunter.level}`;

  const pct = Math.min(100, Math.round((hunter.xp / hunter.xpToNext) * 100));
  document.getElementById('xp-text').textContent = `${hunter.xp} / ${hunter.xpToNext} XP`;
  document.getElementById('xp-fill').style.width = `${pct}%`;
  const pb = document.getElementById('xp-progressbar');
  pb.setAttribute('aria-valuemax', String(hunter.xpToNext));
  pb.setAttribute('aria-valuenow', String(hunter.xp));

  for (const key of ['str', 'agi', 'vit', 'int', 'per']) {
    const val = hunter.stats[key];
    document.getElementById(`val-${key}`).textContent = String(val);
    document.getElementById(`bar-${key}`).style.width = `${Math.min(100, val)}%`;
  }

  document.getElementById('streak-days').textContent = `${hunter.streak} Days`;
  document.getElementById('inventory-count').textContent = `${hunter.elixirs} Elixir${hunter.elixirs === 1 ? '' : 's'}`;
  document.getElementById('soldier-count').textContent = String(hunter.extractedCount);

  document.querySelectorAll('.job-btn').forEach((btn) => {
    const isMatch = (btn.dataset.theme || 'cyan') === (hunter.theme || 'cyan');
    btn.classList.toggle('is-active', isMatch);
    if (isMatch && btn.dataset.desc) {
      document.getElementById('active-job-desc').textContent = btn.dataset.desc;
    }
  });

  const boxes = document.querySelectorAll('.quest-checkbox');
  let allDone = true;
  boxes.forEach((box) => {
    const key = box.dataset.quest;
    box.checked = Boolean(hunter.dailyQuests[key]);
    if (!box.checked) allDone = false;
  });

  const claimBtn = document.getElementById('claim-daily-btn');
  if (hunter.dailyClaimed) {
    claimBtn.disabled = true;
    claimBtn.textContent = '✓ Daily Reward Claimed';
  } else {
    claimBtn.disabled = !allDone;
    claimBtn.textContent = allDone ? 'Claim Daily Reward (+170 XP)' : 'Complete All 4 Tasks to Claim';
  }

  const guildPct = Math.min(100, Math.round((hunter.guildReps / 3000) * 100));
  document.getElementById('guild-hp-text').textContent = `${hunter.guildReps.toLocaleString('en-IN')} / 3,000 REPS`;
  document.getElementById('guild-hp-fill').style.width = `${guildPct}%`;
  document.getElementById('guild-progressbar').setAttribute('aria-valuenow', String(hunter.guildReps));
}

// Job Class Buttons
document.querySelectorAll('.job-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.job-btn').forEach((b) => b.classList.remove('is-active'));
    btn.classList.add('is-active');
    const jobLabel = btn.textContent.replace(/^[^\w]+/, '').trim();
    hunter.job = jobLabel;
    applyTheme(btn.dataset.theme || 'cyan');
    document.getElementById('active-job-desc').textContent = btn.dataset.desc || jobLabel;
    saveState();
    renderHunterStatus();
    playSystemChime('ping');
    showSystemToast('JOB CHANGE', `Class switched to ${jobLabel}`);
  });
});

// Skill Activation Buffs
document.querySelectorAll('.skill-card').forEach((card) => {
  card.addEventListener('click', () => {
    const stat = card.dataset.stat;
    const xp = Number(card.dataset.xp || 20);
    const title = card.querySelector('strong')?.textContent || 'Skill';
    card.classList.add('is-buffed');
    addXp(xp, stat, 1);
    showSystemToast('SKILL ACTIVATED', `${title} active (+1 ${stat.toUpperCase()}, +${xp} XP)`);
    speakAsSystem(`Skill activated: ${title}.`);
    setTimeout(() => card.classList.remove('is-buffed'), 2800);
  });
});

document.querySelectorAll('.quest-checkbox').forEach((box) => {
  box.addEventListener('change', () => {
    const key = box.dataset.quest;
    hunter.dailyQuests[key] = box.checked;
    if (box.checked) playSystemChime('ping');
    saveState();
    renderHunterStatus();
  });
});

document.getElementById('claim-daily-btn').addEventListener('click', () => {
  if (hunter.dailyClaimed) return;
  hunter.dailyClaimed = true;
  hunter.streak += 1;
  addXp(170, 'vit', 2);
  const msg = 'Daily Quest complete! Streak +1, Vitality +2, +170 XP awarded. Penalty Zone avoided.';
  showSystemToast('DAILY QUEST CLEAR', '+170 XP • Streak +1 • Vitality +2');
  appendMessage('system', msg);
  speakAsSystem(msg);
});

document.getElementById('reset-hunter-btn').addEventListener('click', () => {
  hunter = {
    name: 'AARAV',
    job: 'Shadow Monarch',
    theme: 'cyan',
    level: 1,
    xp: 0,
    xpToNext: 150,
    streak: 1,
    elixirs: 0,
    stats: { str: 10, agi: 10, vit: 10, int: 10, per: 10 },
    dailyQuests: { pushups: false, squats: false, burpees: false, run: false },
    dailyClaimed: false,
    guildReps: 1840,
    extractedCount: 3,
  };
  saveState();
  renderHunterStatus();
  showSystemToast('SYSTEM RESET', 'Returned to Level 1 (E-Rank: Weakest Hunter)');
  appendMessage('system', 'Hunter reset to Level 1 (E-Rank: Weakest Hunter). Time to grind again. Arise.');
});

// Daily Quest live countdown timer
let countdownSeconds = 14 * 3600 + 22 * 60 + 9;
setInterval(() => {
  countdownSeconds = countdownSeconds > 0 ? countdownSeconds - 1 : 86400;
  const h = String(Math.floor(countdownSeconds / 3600)).padStart(2, '0');
  const m = String(Math.floor((countdownSeconds % 3600) / 60)).padStart(2, '0');
  const s = String(countdownSeconds % 60).padStart(2, '0');
  document.getElementById('quest-countdown').textContent = `${h}:${m}:${s} LEFT`;
}, 1000);

// ---------------------------------------------------------------------------
// 10. ACCESSIBLE TABS (with focusgroup fallback & beforematch support)
// ---------------------------------------------------------------------------
const tabList = document.querySelector('#raids-tabs [role="tablist"]');
const tabs = Array.from(tabList.querySelectorAll('[role="tab"]'));
const panels = Array.from(document.querySelectorAll('#raids-tabs [role="tabpanel"]'));

function selectTab(targetTab, moveFocus = false) {
  tabs.forEach((tab, index) => {
    const isSelected = tab === targetTab;
    tab.setAttribute('aria-selected', String(isSelected));
    tab.toggleAttribute('focusgroupstart', isSelected);
    if (!Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
      tab.tabIndex = isSelected ? 0 : -1;
    }
    const panel = panels[index];
    if (isSelected) {
      panel.hidden = false;
      panel.tabIndex = 0;
    } else {
      panel.hidden = 'until-found';
      panel.removeAttribute('tabindex');
    }
  });
  if (moveFocus) {
    targetTab.focus();
    targetTab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }
}

tabs.forEach((tab) => {
  tab.addEventListener('click', () => selectTab(tab));
});

if (!Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
  tabs.forEach((tab, i) => {
    tab.tabIndex = i === 0 ? 0 : -1;
    tab.addEventListener('keydown', (e) => {
      let nextIdx = null;
      if (e.key === 'ArrowRight') nextIdx = (i + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;
      if (nextIdx !== null) {
        e.preventDefault();
        selectTab(tabs[nextIdx], true);
      }
    });
  });
}

panels.forEach((panel, index) => {
  panel.addEventListener('beforematch', () => selectTab(tabs[index]));
});

// ---------------------------------------------------------------------------
// 11. NUTRITION & SHADOW ARMY EXTRACTION INTERACTIONS
// ---------------------------------------------------------------------------
document.querySelectorAll('.meal-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const name = btn.dataset.name;
    const protein = btn.dataset.protein;
    const cost = btn.dataset.cost;
    addXp(60, 'int', 2);
    const feedback = `Nutrition Quest Complete: ${name} (${protein}g protein • ${cost}). Intelligence +2, +60 XP!`;
    document.getElementById('meal-feedback').textContent = feedback;
    showSystemToast('NUTRITION QUEST', `${name} logged (+2 INT, +60 XP)`);
    appendMessage('system', feedback);
    speakAsSystem(`Shabash Hunter. ${name} logged. Intelligence plus 2.`);
  });
});

document.getElementById('contribute-reps-btn').addEventListener('click', () => {
  hunter.guildReps = Math.min(3000, hunter.guildReps + 50);
  addXp(25, 'str', 1);
  showSystemToast('GUILD RAID', '+50 Reps dealt to Vulcan (+25 XP)');
  if (hunter.guildReps >= 3000) {
    appendMessage('system', 'GUILD RAID VICTORY! Vulcan defeated by your Shadow Army! +1 Elixir awarded.');
    hunter.elixirs += 1;
    saveState();
    renderHunterStatus();
  }
});

const EXTRA_SOLDIERS = [
  { rank: 'B', cls: 'rank-b', name: 'Beru-Vikram (Bhopal)', meta: '29-day streak • AGI 44 • HIIT Assassin' },
  { rank: 'C', cls: 'rank-c', name: 'Tusk-Rohan (Patna)', meta: '18-day streak • STR 35 • Squat Specialist' },
];

function appendExtractedSoldier(soldier) {
  const li = document.createElement('li');
  li.className = 'soldier-row';

  const rankSpan = document.createElement('span');
  rankSpan.className = `soldier-rank ${soldier.cls}`;
  rankSpan.textContent = soldier.rank;

  const metaDiv = document.createElement('div');
  metaDiv.className = 'soldier-meta';
  const strong = document.createElement('strong');
  strong.textContent = soldier.name;
  const sub = document.createElement('span');
  sub.textContent = soldier.meta;
  metaDiv.append(strong, sub);

  const statusSpan = document.createElement('span');
  statusSpan.className = 'soldier-status online';
  statusSpan.textContent = 'EXTRACTED';

  li.append(rankSpan, metaDiv, statusSpan);
  document.getElementById('soldier-list').append(li);
}

for (let i = 3; i < hunter.extractedCount; i++) {
  if (EXTRA_SOLDIERS[i - 3]) appendExtractedSoldier(EXTRA_SOLDIERS[i - 3]);
}

document.getElementById('copy-invite-btn').addEventListener('click', async () => {
  triggerAriseSequence('SHADOW EXTRACTION // JOINED THE MONARCH');
  if (hunter.extractedCount < 5) {
    const soldier = EXTRA_SOLDIERS[hunter.extractedCount - 3];
    if (soldier) {
      appendExtractedSoldier(soldier);
      hunter.extractedCount += 1;
      saveState();
      renderHunterStatus();
    }
  }
  const inviteText = `Arise, Hunter! Join my Shadow Army on ARISE (Solo Leveling Voice Gym App). Code: MONARCH-${hunter.level}X`;
  try {
    await navigator.clipboard.writeText(inviteText);
    showSystemToast('SHADOW EXTRACTION', 'Soldier summoned & invite copied for WhatsApp!');
  } catch {
    showSystemToast('SHADOW EXTRACTION', `Code: MONARCH-${hunter.level}X`);
  }
});

// ---------------------------------------------------------------------------
// 12. NATIVE <DIALOG> MODALS, INVOKER FALLBACK & DUNGEON RUNNER
// ---------------------------------------------------------------------------
const penaltyDialog = document.getElementById('penalty-dialog');
const dungeonDialog = document.getElementById('dungeon-dialog');
const awakeningDialog = document.getElementById('awakening-dialog');

if (!('commandForElement' in HTMLButtonElement.prototype)) {
  document.querySelectorAll('button[command="show-modal"][commandfor]').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById(btn.getAttribute('commandfor'))?.showModal();
    });
  });
}

if (!('closedBy' in HTMLDialogElement.prototype)) {
  const outside = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, dialog); });
    dialog.addEventListener('pointerup', (e) => { if (pressedOutside && outside(e, dialog)) dialog.close(); });
  }
}

document.querySelectorAll('dialog').forEach((dialog) => {
  dialog.addEventListener('close', () => {
    if (dialog === penaltyDialog && dialog.returnValue === 'accept') {
      hunter.stats.vit = Math.max(1, hunter.stats.vit - 3);
      saveState();
      renderHunterStatus();
      showSystemToast('PENALTY APPLIED', 'Vitality -3. Never skip your Daily Quest.');
      appendMessage('system', 'Penalty simulated: Vitality -3. Never skip your Daily Quest.');
    }
    dialog.returnValue = '';
  });
});

document.getElementById('trigger-penalty-btn').addEventListener('click', () => {
  playSystemChime('danger');
  speakAsSystem('Warning. Daily Quest incomplete. Penalty Zone mein entry ho rahi hai.');
});

const DUNGEONS = {
  'demon-castle': {
    gate: 'D-RANK BLUE GATE',
    title: 'Demon Castle: Chest Raid',
    exercises: [
      { name: 'Flat Barbell Bench Press', target: '65 kg × 8 reps' },
      { name: 'Incline Dumbbell Press', target: '22.5 kg × 10 reps' },
      { name: 'Weighted Chest Dips', target: 'BW + 10 kg × 10 reps' },
    ],
    stat: 'str',
  },
  'spider-dungeon': {
    gate: 'C-RANK GATE',
    title: 'Spider Dungeon: Back & Biceps',
    exercises: [
      { name: 'Barbell Deadlift', target: '95 kg × 6 reps' },
      { name: 'Strict Pull-ups', target: '10 reps' },
      { name: 'Hammer Curls', target: '15 kg × 12 reps' },
    ],
    stat: 'str',
  },
  'wolf-dungeon': {
    gate: 'B-RANK RED GATE',
    title: 'Wolf Dungeon: Leg Annihilation',
    exercises: [
      { name: 'Barbell Back Squat', target: '90 kg × 8 reps' },
      { name: 'Romanian Deadlift', target: '75 kg × 10 reps' },
      { name: 'Walking Lunges', target: '20 steps each leg' },
    ],
    stat: 'agi',
  },
  'boss-igris': {
    gate: 'BOSS RAID // C-RANK TRIAL',
    title: 'Igris, The Blood-Red Knight',
    exercises: [
      { name: 'Bench Press (1.0× BW)', target: '70 kg × 8 reps' },
      { name: 'Squat (1.25× BW)', target: '87.5 kg × 5 reps' },
      { name: '2 km Pace Run', target: 'Under 10:30' },
    ],
    stat: 'str',
  },
  'boss-cerberus': {
    gate: 'BOSS RAID // B-RANK TRIAL',
    title: 'Cerberus, Gatekeeper of Hell',
    exercises: [
      { name: 'Deadlift (1.75× BW)', target: '122.5 kg × 3 reps' },
      { name: 'Strict Pull-ups', target: '12 reps unbroken' },
      { name: 'Shadow Endurance Plank', target: '3:00 hold' },
    ],
    stat: 'vit',
  },
  'boss-monarch': {
    gate: 'FINAL BOSS // S-RANK TRIAL',
    title: 'Shadow Monarch Awakening',
    exercises: [
      { name: 'Bench 1.5× BW', target: '105 kg × 3 reps' },
      { name: 'Squat 2.0× BW', target: '140 kg × 3 reps' },
      { name: 'Deadlift 2.25× BW', target: '160 kg × 2 reps' },
    ],
    stat: 'str',
  },
};

let currentDungeon = null;
let currentExIndex = 0;
let restTimerId = null;

function renderDungeonStep() {
  if (!currentDungeon) return;
  const ex = currentDungeon.exercises[currentExIndex];
  document.getElementById('dungeon-gate-tag').textContent = currentDungeon.gate;
  document.getElementById('dungeon-title').textContent = currentDungeon.title;
  document.getElementById('runner-ex-name').textContent = ex.name;
  document.getElementById('runner-ex-target').textContent = `Stage ${currentExIndex + 1} of ${currentDungeon.exercises.length} • ${ex.target}`;
}

function startDungeonRestTimer(seconds = 60) {
  clearInterval(restTimerId);
  let remaining = seconds;
  const timerEl = document.getElementById('runner-timer');
  const update = () => {
    const mm = String(Math.floor(remaining / 60)).padStart(2, '0');
    const ss = String(remaining % 60).padStart(2, '0');
    timerEl.textContent = `${mm}:${ss}`;
  };
  update();
  restTimerId = setInterval(() => {
    remaining -= 1;
    update();
    if (remaining <= 0) {
      clearInterval(restTimerId);
      playSystemChime('ping');
      speakAsSystem('Rest over, Hunter. Next exercise start kar.');
    }
  }, 1000);
}

document.querySelectorAll('.enter-dungeon-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    currentDungeon = DUNGEONS[btn.dataset.dungeon];
    currentExIndex = 0;
    clearInterval(restTimerId);
    document.getElementById('runner-timer').textContent = '00:00';
    renderDungeonStep();
    dungeonDialog.showModal();
    speakAsSystem(`${currentDungeon.title} entered. First exercise: ${currentDungeon.exercises[0].name}.`);
  });
});

document.getElementById('log-dungeon-set-btn').addEventListener('click', () => {
  if (!currentDungeon) return;
  addXp(35, currentDungeon.stat, 1);
  if (currentExIndex < currentDungeon.exercises.length - 1) {
    currentExIndex += 1;
    renderDungeonStep();
    startDungeonRestTimer(60);
    speakAsSystem(`Set complete. Plus 35 XP. 60 second rest timer started. Next: ${currentDungeon.exercises[currentExIndex].name}.`);
  } else {
    clearInterval(restTimerId);
    hunter.elixirs += 1;
    addXp(100, currentDungeon.stat, 2);
    dungeonDialog.close();
    triggerAriseSequence('DUNGEON CLEARED // ITEM DROP ACQUIRED');
    const clearMsg = `DUNGEON CLEARED: ${currentDungeon.title}! Item Drop: Elixir of Recovery (+1). +100 Bonus XP!`;
    showSystemToast('DUNGEON CLEARED', `${currentDungeon.title} (+100 XP, +1 Elixir)`);
    appendMessage('system', clearMsg);
    speakAsSystem(`Dungeon cleared, Hunter. Elixir of Recovery acquired.`);
  }
});

dungeonDialog.addEventListener('close', () => clearInterval(restTimerId));

document.querySelectorAll('.select-plan-btn').forEach((link) => {
  link.addEventListener('click', () => {
    const planSelect = document.getElementById('hunter-plan');
    if (planSelect && link.dataset.plan) planSelect.value = link.dataset.plan;
  });
});

// ---------------------------------------------------------------------------
// 13. FORM VALIDATION AFTER INTERACTION (:user-invalid + ARIA SYNC + FALLBACK)
// ---------------------------------------------------------------------------
const awakeningForm = document.getElementById('awakening-form');

const linkError = (el, shown) => {
  const errorId = el.dataset.error;
  if (!errorId) return;
  const ids = (el.getAttribute('aria-describedby') || '').split(/\s+/).filter((id) => id && id !== errorId);
  if (shown) ids.push(errorId);
  if (ids.length) el.setAttribute('aria-describedby', ids.join(' '));
  else el.removeAttribute('aria-describedby');
};

const announcer = document.createElement('div');
announcer.setAttribute('aria-live', 'polite');
announcer.classList.add('visually-hidden');
document.body.append(announcer);

let announceTimer;
let announcedField;

const spokenText = (node) => {
  const copy = node.cloneNode(true);
  copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => n.replaceWith(`${n.getAttribute('aria-label')}: `));
  return copy.textContent.replace(/\s+/g, ' ').trim();
};

const announceError = (el) => {
  const error = document.getElementById(el.dataset.error);
  if (!error) return;
  const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : '';
  clearTimeout(announceTimer);
  announcer.textContent = '';
  announcedField = el;
  announceTimer = setTimeout(() => {
    announcer.textContent = label + spokenText(error);
  }, 500);
};

const supportsUserInvalid = CSS.supports('selector(:user-invalid)');
const dirtyState = new WeakMap();
const flagged = new WeakSet();
const announced = new WeakSet();

const syncAria = (el, announce = false) => {
  if (!el.matches?.('input, select, textarea')) return;
  const invalid = supportsUserInvalid
    ? el.matches(':user-invalid')
    : el.classList.contains('user-invalid-fallback');

  if (invalid) {
    if (announce && !announced.has(el)) {
      announceError(el);
      announced.add(el);
    }
    el.setAttribute('aria-invalid', 'true');
    linkError(el, true);
    flagged.add(el);
  } else if (flagged.has(el) || el.getAttribute('aria-invalid') !== 'true') {
    el.setAttribute('aria-invalid', 'false');
    linkError(el, false);
    flagged.delete(el);
    announced.delete(el);
    if (announcedField === el) {
      clearTimeout(announceTimer);
      announcer.textContent = '';
    }
  }
};

awakeningForm.querySelectorAll('input, select').forEach((el) => syncAria(el));

if (!supportsUserInvalid) {
  const updateFallback = (input) => {
    const isValid = input.validity.valid;
    input.classList.toggle('user-invalid-fallback', !isValid);
    input.classList.toggle('user-valid-fallback', isValid);
  };

  awakeningForm.addEventListener('blur', (e) => {
    const input = e.target;
    if (!input.checkValidity) return;
    const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
    state.hasBlurred = true;
    dirtyState.set(input, state);
    if (state.hasInteracted) updateFallback(input);
    syncAria(input, true);
  }, true);

  awakeningForm.addEventListener('input', (e) => {
    const input = e.target;
    if (!input.checkValidity) return;
    const state = dirtyState.get(input) || { hasInteracted: false, hasBlurred: false };
    state.hasInteracted = true;
    dirtyState.set(input, state);
    if (state.hasBlurred) updateFallback(input);
    if (input.hasAttribute('aria-invalid')) syncAria(input);
  });
} else {
  awakeningForm.addEventListener('blur', (e) => syncAria(e.target, true), true);
  awakeningForm.addEventListener('input', (e) => {
    if (e.target.hasAttribute('aria-invalid')) syncAria(e.target);
  });
}

awakeningForm.addEventListener('change', (e) => syncAria(e.target, true), true);

awakeningForm.addEventListener('invalid', (e) => {
  if (!supportsUserInvalid) {
    dirtyState.set(e.target, { hasInteracted: true, hasBlurred: true });
    e.target.classList.toggle('user-invalid-fallback', !e.target.validity.valid);
  }
  announced.add(e.target);
  syncAria(e.target);
}, true);

awakeningForm.addEventListener('submit', (e) => {
  e.preventDefault();
  if (!awakeningForm.checkValidity()) {
    awakeningForm.querySelector(':invalid')?.focus();
    return;
  }

  const formData = new FormData(awakeningForm);
  const enteredName = String(formData.get('hunter_name') || 'Hunter').trim().toUpperCase();
  const city = String(formData.get('city') || 'India').trim();
  const plan = String(formData.get('plan') || 'hunter');
  const planNames = {
    free: 'Awakened (₹0/mo)',
    hunter: 'Hunter License (₹99/mo)',
    monarch: 'Monarch Edition (₹299/mo)',
  };

  hunter.name = enteredName;
  saveState();
  renderHunterStatus();

  document.getElementById('awakening-modal-title').textContent = `Arise, ${enteredName}!`;
  document.getElementById('awakening-modal-msg').textContent =
    `Your Hunter registration from ${city} (${planNames[plan]}) is active in the System simulator. Put on your earbuds and conquer the gym.`;
  awakeningDialog.showModal();
  playSystemChime('levelup');
  speakAsSystem(`System contract accepted. Arise, Hunter ${enteredName}.`);
});

// Initialize Canvas & State
startManaCanvas();
renderHunterStatus();
