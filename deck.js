/**
 * ARISE Submission Deck — Carousel, Toolbar, Overview & PDF Print Logic
 */

const track = document.getElementById('carousel-track');
const slides = Array.from(track.querySelectorAll('[role="group"][aria-roledescription="slide"]'));
const prevBtn = document.getElementById('prev-slide-btn');
const nextBtn = document.getElementById('next-slide-btn');
const markersNav = document.getElementById('carousel-markers');
const statusRegion = document.getElementById('carousel-status');
const counterEl = document.getElementById('slide-counter');
const notesBar = document.getElementById('speaker-notes-bar');
const notesText = document.getElementById('speaker-notes-text');
const toggleNotesBtn = document.getElementById('toggle-notes-btn');
const overviewDialog = document.getElementById('overview-dialog');
const overviewGrid = document.getElementById('overview-grid');

const prefersReduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// Build marker buttons & overview cards
const markers = slides.map((slide, idx) => {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.setAttribute('aria-label', slide.dataset.markerName || `Go to slide ${idx + 1}`);
  btn.addEventListener('click', () => goToSlide(idx));
  markersNav.append(btn);

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'overview-card';
  const numSpan = document.createElement('span');
  numSpan.textContent = `SLIDE ${String(idx + 1).padStart(2, '0')}`;
  const titleStrong = document.createElement('strong');
  titleStrong.textContent = slide.dataset.markerName?.replace(/^Slide \d+:\s*/, '') || `Slide ${idx + 1}`;
  card.append(numSpan, titleStrong);
  card.addEventListener('click', () => {
    overviewDialog.close();
    goToSlide(idx);
  });
  overviewGrid.append(card);

  return btn;
});

function getNearestIndex() {
  const trackCenter = track.scrollLeft + track.clientWidth / 2;
  let bestIdx = 0;
  let bestDist = Infinity;
  slides.forEach((slide, idx) => {
    const slideCenter = slide.offsetLeft + slide.offsetWidth / 2;
    const dist = Math.abs(slideCenter - trackCenter);
    if (dist < bestDist) {
      bestDist = dist;
      bestIdx = idx;
    }
  });
  return bestIdx;
}

let activeMarkerIdx = -1;
let settledIdx = 0;
let pendingTargetIdx = null;
let hasInitialized = false;

function updateMarkerUI(idx) {
  if (idx === activeMarkerIdx) return;
  activeMarkerIdx = idx;
  markers.forEach((m, i) => {
    if (i === idx) m.setAttribute('aria-current', 'true');
    else m.removeAttribute('aria-current');
  });
  counterEl.textContent = `${String(idx + 1).padStart(2, '0')} / ${String(slides.length).padStart(2, '0')}`;
  notesText.textContent = slides[idx]?.dataset.notes || '';
}

function goToSlide(idx) {
  const clamped = Math.max(0, Math.min(slides.length - 1, idx));
  pendingTargetIdx = clamped;
  updateMarkerUI(clamped);

  const targetSlide = slides[clamped];
  const delta = (targetSlide.offsetLeft + targetSlide.offsetWidth / 2) - (track.scrollLeft + track.clientWidth / 2);
  track.scrollBy({
    left: delta,
    behavior: prefersReduced() ? 'auto' : 'smooth',
  });
}

function onScrollSettled() {
  const idx = getNearestIndex();
  pendingTargetIdx = null;
  updateMarkerUI(idx);

  prevBtn.setAttribute('aria-disabled', String(idx === 0));
  nextBtn.setAttribute('aria-disabled', String(idx === slides.length - 1));

  if (hasInitialized && idx !== settledIdx) {
    statusRegion.textContent = `Slide ${idx + 1} of ${slides.length}`;
  }
  settledIdx = idx;
  hasInitialized = true;
}

prevBtn.addEventListener('click', () => {
  if (prevBtn.getAttribute('aria-disabled') === 'true') return;
  const base = pendingTargetIdx !== null ? pendingTargetIdx : getNearestIndex();
  goToSlide(base - 1);
});

nextBtn.addEventListener('click', () => {
  if (nextBtn.getAttribute('aria-disabled') === 'true') return;
  const base = pendingTargetIdx !== null ? pendingTargetIdx : getNearestIndex();
  goToSlide(base + 1);
});

// Live marker update throttled to rAF (skip while pendingTargetIdx is animating)
let rafScheduled = false;
let fallbackSettleTimer = null;
const supportsScrollEnd = 'onscrollend' in window;

track.addEventListener('scroll', () => {
  if (pendingTargetIdx === null && !rafScheduled) {
    rafScheduled = true;
    requestAnimationFrame(() => {
      rafScheduled = false;
      updateMarkerUI(getNearestIndex());
    });
  }
  if (!supportsScrollEnd) {
    clearTimeout(fallbackSettleTimer);
    fallbackSettleTimer = setTimeout(onScrollSettled, 130);
  }
}, { passive: true });

if (supportsScrollEnd) {
  track.addEventListener('scrollend', onScrollSettled);
}

// Keyboard shortcuts (ArrowLeft / ArrowRight when not inside toolbar or dialog)
document.addEventListener('keydown', (e) => {
  if (overviewDialog.open) return;
  if (e.target.closest('[role="toolbar"], input, textarea, select')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') {
    e.preventDefault();
    const base = pendingTargetIdx !== null ? pendingTargetIdx : getNearestIndex();
    if (base < slides.length - 1) goToSlide(base + 1);
  } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
    e.preventDefault();
    const base = pendingTargetIdx !== null ? pendingTargetIdx : getNearestIndex();
    if (base > 0) goToSlide(base - 1);
  }
});

// Toolbar controls: Notes toggle
toggleNotesBtn.addEventListener('click', () => {
  const isOpen = toggleNotesBtn.getAttribute('aria-pressed') === 'true';
  toggleNotesBtn.setAttribute('aria-pressed', String(!isOpen));
  notesBar.hidden = isOpen;
});

// Toolbar focusgroup fallback (per toolbar guide)
const toolbar = document.querySelector('[role="toolbar"]');
if (!('focusGroup' in HTMLElement.prototype) && toolbar) {
  const items = Array.from(toolbar.querySelectorAll('button, a'));
  items.forEach((el, i) => { el.tabIndex = i ? -1 : 0; });
  toolbar.addEventListener('focusin', ({ target }) => {
    if (items.includes(target)) {
      items.forEach((el) => { el.tabIndex = el === target ? 0 : -1; });
    }
  });
  toolbar.addEventListener('keydown', (e) => {
    const idx = items.indexOf(document.activeElement);
    if (idx === -1) return;
    const rtl = getComputedStyle(toolbar).direction === 'rtl';
    let next = null;
    if (e.key === 'ArrowRight') next = (idx + (rtl ? -1 : 1) + items.length) % items.length;
    else if (e.key === 'ArrowLeft') next = (idx + (rtl ? 1 : -1) + items.length) % items.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = items.length - 1;
    if (next !== null) {
      e.preventDefault();
      items[next].focus();
    }
  });
}

// Dialog fallbacks (`commandfor` + `closedby="any"`)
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
  let pressedOutside = false;
  overviewDialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e, overviewDialog); });
  overviewDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && outside(e, overviewDialog)) overviewDialog.close();
  });
}

overviewDialog.addEventListener('close', () => { overviewDialog.returnValue = ''; });

// Initialize UI state without announcing initial load
onScrollSettled();
