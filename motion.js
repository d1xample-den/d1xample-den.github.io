"use strict";

const hero = document.querySelector(".hero");
const relic = document.querySelector(".relic");
const crestTrigger = document.querySelector(".crest-trigger");
const particles = document.querySelector(".sparkles");
const sigil = document.querySelector(".sigil");
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const fineHover = matchMedia("(hover: hover) and (pointer: fine)");
const motionButton = document.querySelector("#motion-toggle");
const tiltResetters = [];
let motionPaused = false;

function noMotion() {
  return motion.matches || motionPaused;
}

/* Motion Toggle & Persistence */
function applyMotionSetting() {
  document.documentElement.classList.toggle("motion-paused", motionPaused);
  if (motionButton) {
    motionButton.hidden = motion.matches;
    motionButton.setAttribute("aria-pressed", String(motionPaused));
  }
  if (noMotion()) tiltResetters.forEach(reset => reset());
  syncClockTimer();
  syncStormLoop();
  syncBrandGlitch();
  paintStorm(performance.now(), noMotion());
}

try {
  motionPaused = localStorage.getItem("d1xample.motion") === "paused";
} catch {
  // Keep working without storage.
}
motion.addEventListener("change", applyMotionSetting);
motionButton?.addEventListener("click", () => {
  motionPaused = !motionPaused;
  applyMotionSetting();
  try {
    localStorage.setItem("d1xample.motion", motionPaused ? "paused" : "running");
  } catch {
    // Keep selected state for the current session.
  }
});

/* Live Hero Meta: Entry Count & Clock */
const archiveList = document.querySelector("#entries");
const metaCount = document.querySelector("#meta-count");
const metaClock = document.querySelector("#meta-clock");
let clockTimer = 0;

function updateMetaCount() {
  if (!metaCount || !archiveList) return;
  const count = archiveList.querySelectorAll(".card").length;
  metaCount.textContent = String(count).padStart(2, "0");
}

function updateClock() {
  if (!metaClock) return;
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");
  metaClock.textContent = noMotion() ? `${hh}:${mm}` : `${hh}:${mm}:${ss}`;
}

function syncClockTimer() {
  clearInterval(clockTimer);
  clockTimer = 0;
  updateClock();
  if (!noMotion() && !document.hidden && metaClock) {
    clockTimer = setInterval(updateClock, 1000);
  }
}

/* Subtle Dust Particles on Relic */
if (particles) {
  for (let index = 0; index < 14; index += 1) {
    const particle = document.createElement("i");
    particle.style.setProperty("--x", (12 + index * 41 % 78) + "%");
    particle.style.setProperty("--y", (16 + index * 37 % 70) + "%");
    particle.style.setProperty("--duration", (8 + index % 7) + "s");
    particle.style.setProperty("--delay", (-index * 1.7) + "s");
    particle.style.setProperty("--size", (1 + index % 3 * 0.55) + "px");
    particles.append(particle);
  }
}

/* Smooth Inertia 3D Tilt + Specular Light */
function attachTilt(container, target, options) {
  if (!container || !target) return;
  let tx = 0;
  let ty = 0;
  let cx = 0;
  let cy = 0;
  let raf = 0;

  function resetTilt() {
    tx = 0;
    ty = 0;
    cx = 0;
    cy = 0;
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    target.style.removeProperty("--rx");
    target.style.removeProperty("--ry");
    if (options.shift) {
      container.style.removeProperty("--dx");
      container.style.removeProperty("--dy");
    }
    options.lightTarget?.style.removeProperty("--glint");
  }
  tiltResetters.push(resetTilt);

  function step() {
    raf = 0;
    if (noMotion()) {
      resetTilt();
      return;
    }
    cx += (tx - cx) * 0.12;
    cy += (ty - cy) * 0.12;
    target.style.setProperty("--rx", (-cy * options.maxDeg).toFixed(3) + "deg");
    target.style.setProperty("--ry", (cx * options.maxDeg).toFixed(3) + "deg");
    if (options.shift) {
      container.style.setProperty("--dx", (cx * options.shift).toFixed(2) + "px");
      container.style.setProperty("--dy", (cy * options.shift).toFixed(2) + "px");
    }
    if (Math.abs(tx - cx) > 0.002 || Math.abs(ty - cy) > 0.002) {
      raf = requestAnimationFrame(step);
    }
  }

  function schedule() {
    if (!raf) raf = requestAnimationFrame(step);
  }

  container.addEventListener("pointermove", event => {
    if (noMotion() || !fineHover.matches || event.pointerType !== "mouse") return;
    const rect = container.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    tx = Math.max(-1, Math.min(1, nx));
    ty = Math.max(-1, Math.min(1, ny));
    schedule();
    if (options.lightTarget) {
      const lRect = options.lightTarget.getBoundingClientRect();
      if (lRect.width && lRect.height) {
        options.lightTarget.style.setProperty(options.lightX || "--light-x", ((event.clientX - lRect.left) / lRect.width * 100).toFixed(1) + "%");
        options.lightTarget.style.setProperty(options.lightY || "--light-y", ((event.clientY - lRect.top) / lRect.height * 100).toFixed(1) + "%");
        options.lightTarget.style.setProperty("--glint", "1");
      }
    }
  });

  container.addEventListener("pointerleave", () => {
    tx = 0;
    ty = 0;
    schedule();
    options.lightTarget?.style.removeProperty("--glint");
  });
}

attachTilt(hero, crestTrigger, { maxDeg: 6.5, shift: 13, lightTarget: sigil });

/* Card Border Spotlight */
document.addEventListener("pointermove", event => {
  if (noMotion() || !fineHover.matches || event.pointerType !== "mouse") return;
  const spot = event.target.closest(".card, .profiles article.has-link");
  if (spot) {
    const r = spot.getBoundingClientRect();
    if (r.width && r.height) {
      spot.style.setProperty("--mx", (event.clientX - r.left).toFixed(1) + "px");
      spot.style.setProperty("--my", (event.clientY - r.top).toFixed(1) + "px");
    }
  }
}, { passive: true });

/* Top-Layer Exit Helper (Modern Web Guidance) */
let supportsDisplayTransition;
function canTransitionDisplay() {
  if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
  if (!window.CSS?.supports?.("transition-behavior", "allow-discrete") || !document.body) {
    return false;
  }
  const probe = document.createElement("div");
  probe.style.cssText = "transition: display 1s allow-discrete !important; display: block;";
  document.body.appendChild(probe);
  getComputedStyle(probe).display;
  probe.style.display = "none";
  supportsDisplayTransition = getComputedStyle(probe).display === "block";
  probe.remove();
  return supportsDisplayTransition;
}

function supportsTopLayerExit() {
  return Boolean(window.CSS?.supports?.("overlay", "auto") && canTransitionDisplay());
}

async function closeTopLayer(element) {
  if (!element || !element.open || element.hasAttribute("data-closing")) return;
  if (!supportsTopLayerExit() && !noMotion()) {
    element.setAttribute("data-closing", "");
    const animations = element.getAnimations({ subtree: true });
    if (animations.length > 0) {
      await Promise.race([
        Promise.allSettled(animations.map(a => a.finished)),
        new Promise(r => setTimeout(r, 450))
      ]);
    }
    if (!element.hasAttribute("data-closing")) return;
    element.removeAttribute("data-closing");
  }
  element.close();
}
window.d1CloseDialog = closeTopLayer;

/* Lightbox 2.0 (Zoom & Pan) */
const crestView = document.querySelector("#crest-dialog");
const lightboxCaption = document.querySelector("#lightbox-caption");
const lightboxZoomBtn = document.querySelector("#lightbox-zoom");
const lightboxBgBtn = document.querySelector("#lightbox-bg");
const lightboxStage = crestView?.querySelector(".lightbox-stage");
const lightboxImg = crestView?.querySelector(".lightbox-stage img");

let zoomScale = 1;
let panX = 0;
let panY = 0;
let dragStart = null;

function applyZoom() {
  if (!crestView || !lightboxImg) return;
  const zoomed = zoomScale > 1.01;
  if (!zoomed) {
    panX = 0;
    panY = 0;
  } else if (lightboxStage) {
    const maxPanX = Math.max(0, (lightboxImg.clientWidth * zoomScale - lightboxStage.clientWidth) / 2 + 40);
    const maxPanY = Math.max(0, (lightboxImg.clientHeight * zoomScale - lightboxStage.clientHeight) / 2 + 40);
    panX = Math.max(-maxPanX, Math.min(maxPanX, panX));
    panY = Math.max(-maxPanY, Math.min(maxPanY, panY));
  }
  crestView.style.setProperty("--zoom", zoomScale.toFixed(2));
  crestView.style.setProperty("--pan-x", panX.toFixed(1) + "px");
  crestView.style.setProperty("--pan-y", panY.toFixed(1) + "px");
  crestView.setAttribute("data-zoom", String(zoomed));
  if (lightboxZoomBtn) {
    lightboxZoomBtn.textContent = zoomScale.toFixed(zoomScale % 1 === 0 ? 0 : 1) + "×";
    lightboxZoomBtn.setAttribute("aria-pressed", String(zoomed));
  }
}

function openLightbox(src, alt, label, isSignature) {
  if (!crestView || !lightboxImg) return;
  crestView.removeAttribute("data-closing");
  crestView.classList.toggle("signature-view", Boolean(isSignature));
  lightboxImg.src = src;
  lightboxImg.alt = alt;
  if (lightboxCaption) lightboxCaption.textContent = label;
  crestView.setAttribute("aria-label", label);
  zoomScale = 1;
  panX = 0;
  panY = 0;
  applyZoom();
  crestView.showModal();
}

archiveList?.addEventListener("click", event => {
  const zoom = event.target.closest(".photo-zoom");
  if (!zoom) return;
  const image = zoom.querySelector("img");
  openLightbox(image.src, image.alt, image.alt || "Изображение из архива", false);
});

lightboxZoomBtn?.addEventListener("click", () => {
  zoomScale = zoomScale > 1.05 ? 1 : 2;
  applyZoom();
});

lightboxBgBtn?.addEventListener("click", () => {
  const grid = crestView.getAttribute("data-bg") !== "grid";
  if (grid) crestView.setAttribute("data-bg", "grid");
  else crestView.removeAttribute("data-bg");
  lightboxBgBtn.setAttribute("aria-pressed", String(grid));
  lightboxBgBtn.textContent = grid ? "Фон: сетка" : "Фон: чёрный";
});

lightboxStage?.addEventListener("dblclick", () => {
  zoomScale = zoomScale > 1.05 ? 1 : 2;
  applyZoom();
});

lightboxStage?.addEventListener("wheel", event => {
  event.preventDefault();
  const delta = event.deltaY < 0 ? 0.25 : -0.25;
  zoomScale = Math.max(1, Math.min(2.5, Number((zoomScale + delta).toFixed(2))));
  applyZoom();
}, { passive: false });

lightboxStage?.addEventListener("pointerdown", event => {
  if (zoomScale <= 1.01 || event.button !== 0) return;
  dragStart = { x: event.clientX - panX, y: event.clientY - panY, id: event.pointerId };
  crestView.classList.add("is-panning");
  lightboxStage.setPointerCapture(event.pointerId);
});

lightboxStage?.addEventListener("pointermove", event => {
  if (!dragStart || event.pointerId !== dragStart.id) return;
  panX = event.clientX - dragStart.x;
  panY = event.clientY - dragStart.y;
  applyZoom();
});

function stopPan(event) {
  if (!dragStart || event.pointerId !== dragStart.id) return;
  dragStart = null;
  crestView?.classList.remove("is-panning");
}
lightboxStage?.addEventListener("pointerup", stopPan);
lightboxStage?.addEventListener("pointercancel", stopPan);

crestView?.querySelector("[data-close]")?.addEventListener("click", () => closeTopLayer(crestView));
crestView?.addEventListener("cancel", event => {
  event.preventDefault();
  closeTopLayer(crestView);
});
crestView?.addEventListener("click", event => {
  if (event.target !== crestView) return;
  const bounds = crestView.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) {
    closeTopLayer(crestView);
  }
});

/* Archive Modal */
const archiveDialog = document.querySelector("#archive-dialog");
const openArchiveBtn = document.querySelector("#open-archive");
openArchiveBtn?.addEventListener("click", () => {
  if (!archiveDialog) return;
  archiveDialog.removeAttribute("data-closing");
  archiveDialog.showModal();
});
archiveDialog?.querySelector("[data-close]")?.addEventListener("click", () => closeTopLayer(archiveDialog));
archiveDialog?.addEventListener("cancel", event => {
  event.preventDefault();
  closeTopLayer(archiveDialog);
});
archiveDialog?.addEventListener("click", event => {
  if (event.target !== archiveDialog) return;
  const bounds = archiveDialog.getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) {
    closeTopLayer(archiveDialog);
  }
});

/* Archive Search & View Transitions */
if (archiveList) {
  const searchPanel = document.createElement("div");
  searchPanel.className = "archive-search";
  searchPanel.hidden = true;
  const searchField = document.createElement("input");
  searchField.type = "search";
  searchField.placeholder = "Поиск по архиву";
  searchField.setAttribute("aria-label", "Поиск по архиву");
  const filterLabel = document.createElement("label");
  const pinFilter = document.createElement("input");
  pinFilter.type = "checkbox";
  filterLabel.append(pinFilter, " Закреплённые");
  const matches = document.createElement("small");
  matches.setAttribute("role", "status");
  searchPanel.append(searchField, filterLabel, matches);
  archiveList.before(searchPanel);

  function searchable(value) {
    return value.toLocaleLowerCase("ru").replaceAll("ё", "е");
  }

  function applyFilter() {
    const cards = [...archiveList.querySelectorAll(".card")];
    searchPanel.hidden = cards.length < 6;
    if (searchPanel.hidden) {
      searchField.value = "";
      pinFilter.checked = false;
    }
    const words = searchable(searchField.value.trim()).split(/\s+/).filter(Boolean);
    let visible = 0;
    for (const card of cards) {
      const vtId = (card.dataset.entry || String(visible)).replace(/[^a-z0-9_-]/gi, "");
      card.style.viewTransitionName = "entry-" + vtId;
      const copy = searchable([card.querySelector("h3"), card.querySelector("p"), card.querySelector("a")]
        .map(node => node?.textContent ?? "").join(" "));
      card.hidden = (pinFilter.checked && !card.hasAttribute("data-pinned")) || !words.every(word => copy.includes(word));
      if (!card.hidden) visible++;
    }
    matches.textContent = words.length || pinFilter.checked ? "Показано " + visible + " из " + cards.length : "";
  }

  function filterArchive(animate) {
    if (animate && typeof document.startViewTransition === "function" && !noMotion()) {
      document.startViewTransition(() => applyFilter());
    } else {
      applyFilter();
    }
  }

  searchField.addEventListener("input", () => filterArchive(true));
  pinFilter.addEventListener("change", () => filterArchive(true));
  new MutationObserver(() => {
    updateMetaCount();
    filterArchive(false);
  }).observe(archiveList, { childList: true });
  updateMetaCount();
  filterArchive(false);
}

let pointer = null;

addEventListener("pointermove", event => {
  if (event.pointerType === "mouse") pointer = { x: event.clientX, y: event.clientY };
}, { passive: true });
document.documentElement.addEventListener("pointerleave", () => { pointer = null; });
addEventListener("resize", () => paintStorm(performance.now(), noMotion()));
document.addEventListener("visibilitychange", () => {
  syncClockTimer();
  syncStormLoop();
  syncBrandGlitch();
});

/* Monochrome Rain & Lightning Storm Canvas */
const stormCanvas = document.querySelector(".storm-canvas");
let stormRaf = 0;
let stormLast = 0;
let stormDrops = [];
let stormSplashes = [];
let stormWidth = 0;
let stormHeight = 0;
let lightningBolt = null;
let nextStrikeAt = performance.now() + 2200;

function initDrops(width, height) {
  stormWidth = width;
  stormHeight = height;
  const count = width > 780 ? 115 : 55;
  stormDrops = [];
  for (let i = 0; i < count; i++) {
    const layer = i % 3;
    const speedBase = layer === 0 ? 480 : layer === 1 ? 740 : 1040;
    stormDrops.push({
      x: Math.random() * (width + 180) - 90,
      y: Math.random() * height,
      len: (layer === 0 ? 14 : layer === 1 ? 22 : 31) + Math.random() * 14,
      speed: speedBase + Math.random() * 180,
      width: layer === 0 ? 0.6 : layer === 1 ? 0.85 : 1.15,
      alpha: (layer === 0 ? 0.08 : layer === 1 ? 0.17 : 0.29) + Math.random() * 0.08,
      layer
    });
  }
  stormSplashes = [];
}

function buildBoltSegment(x1, y1, x2, y2, displace, depth) {
  if (depth <= 0 || displace < 3.5) return [[x1, y1, x2, y2]];
  const mx = (x1 + x2) * 0.5 + (Math.random() - 0.5) * displace;
  const my = (y1 + y2) * 0.5 + (Math.random() - 0.5) * displace * 0.35;
  return [
    ...buildBoltSegment(x1, y1, mx, my, displace * 0.54, depth - 1),
    ...buildBoltSegment(mx, my, x2, y2, displace * 0.54, depth - 1)
  ];
}

function triggerLightning(originX) {
  if (!stormCanvas || noMotion()) return;
  const width = stormCanvas.clientWidth || innerWidth;
  const height = stormCanvas.clientHeight || innerHeight;
  const startX = typeof originX === "number" ? originX : width * (0.12 + Math.random() * 0.76);
  const endX = startX + (Math.random() - 0.5) * Math.min(240, width * 0.24);
  const endY = height * (0.48 + Math.random() * 0.36);
  const trunk = buildBoltSegment(startX, -10, endX, endY, Math.min(130, width * 0.14), 5);
  const branches = [];
  const forkCount = 2 + Math.floor(Math.random() * 3);
  for (let f = 0; f < forkCount; f++) {
    const seg = trunk[Math.floor(trunk.length * (0.18 + Math.random() * 0.55))];
    if (!seg) continue;
    const fx = seg[2];
    const fy = seg[3];
    const dir = Math.random() < 0.5 ? -1 : 1;
    const bEndX = fx + dir * (45 + Math.random() * 110);
    const bEndY = fy + (60 + Math.random() * (height * 0.24));
    branches.push(buildBoltSegment(fx, fy, bEndX, bEndY, 38, 3));
  }
  lightningBolt = {
    startX,
    endY,
    trunk,
    branches,
    born: performance.now(),
    life: 560,
    isMobile: width <= 780
  };
}
window.d1TriggerLightning = triggerLightning;

function drawBoltLines(ctx, segments, lineWidth, color) {
  ctx.beginPath();
  for (const [x1, y1, x2, y2] of segments) {
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
  }
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function paintStorm(now, still) {
  if (!stormCanvas) return;
  const width = stormCanvas.clientWidth;
  const height = stormCanvas.clientHeight;
  if (!width || !height) return;

  const ratio = Math.min(devicePixelRatio, 2);
  const pw = Math.round(width * ratio);
  const ph = Math.round(height * ratio);
  if (stormCanvas.width !== pw || stormCanvas.height !== ph) {
    stormCanvas.width = pw;
    stormCanvas.height = ph;
  }
  if (!stormDrops.length || Math.abs(stormWidth - width) > 20 || Math.abs(stormHeight - height) > 20) {
    initDrops(width, height);
  }

  const dt = stormLast ? Math.min(0.05, (now - stormLast) / 1000) : 0.016;
  stormLast = now;

  if (!still && now >= nextStrikeAt) {
    triggerLightning();
    nextStrikeAt = now + 5500 + Math.random() * 6000;
  }

  let flash = 0;
  if (still) {
    lightningBolt = null;
  } else if (lightningBolt) {
    const age = now - lightningBolt.born;
    if (age >= lightningBolt.life) {
      lightningBolt = null;
    } else {
      const progress = age / lightningBolt.life;
      // Smooth single-decay envelope without rapid strobing
      flash = progress < 0.1 ? progress / 0.1 : Math.pow(1 - (progress - 0.1) / 0.9, 1.9);
    }
  }

  const windTilt = pointer ? ((pointer.x / Math.max(1, width)) - 0.5) * 0.1 + 0.19 : 0.19;
  const ctx = stormCanvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  if (flash > 0.01 && lightningBolt) {
    const glow = ctx.createRadialGradient(
      lightningBolt.startX,
      height * 0.08,
      10,
      lightningBolt.startX,
      height * 0.25,
      Math.max(width, height) * 0.72
    );
    const glowGain = lightningBolt.isMobile ? 0.58 : 1;
    glow.addColorStop(0, `rgba(235, 235, 235, ${(0.15 * flash * glowGain).toFixed(3)})`);
    glow.addColorStop(0.45, `rgba(180, 180, 180, ${(0.06 * flash * glowGain).toFixed(3)})`);
    glow.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, width, height);

    const intensity = lightningBolt.isMobile ? 0.58 : 1;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    drawBoltLines(ctx, lightningBolt.trunk, 6.5, `rgba(210, 210, 210, ${(0.14 * flash * intensity).toFixed(3)})`);
    drawBoltLines(ctx, lightningBolt.trunk, 2.2, `rgba(235, 235, 235, ${(0.48 * flash * intensity).toFixed(3)})`);
    drawBoltLines(ctx, lightningBolt.trunk, 0.95, `rgba(255, 255, 255, ${(0.88 * flash * intensity).toFixed(3)})`);
    for (const branch of lightningBolt.branches) {
      drawBoltLines(ctx, branch, 2.6, `rgba(205, 205, 205, ${(0.1 * flash * intensity).toFixed(3)})`);
      drawBoltLines(ctx, branch, 0.75, `rgba(245, 245, 245, ${(0.55 * flash * intensity).toFixed(3)})`);
    }
  }

  const glintBoost = 1 + flash * 0.75;
  ctx.lineCap = "round";
  for (const drop of stormDrops) {
    if (!still) {
      drop.x += drop.speed * windTilt * dt;
      drop.y += drop.speed * dt;
      if (drop.y - drop.len > height) {
        if (drop.layer === 2 && stormSplashes.length < 28) {
          stormSplashes.push({ x: drop.x, y: height - 2, vx: (Math.random() - 0.5) * 32, vy: -18 - Math.random() * 24, life: 1 });
        }
        drop.y = -drop.len - Math.random() * 40;
        drop.x = Math.random() * (width + 180) - 90;
      }
    }
    const dx = drop.len * windTilt;
    const dy = drop.len;
    const alpha = Math.min(0.55, drop.alpha * glintBoost);
    ctx.beginPath();
    ctx.moveTo(drop.x - dx, drop.y - dy);
    ctx.lineTo(drop.x, drop.y);
    ctx.lineWidth = drop.width;
    ctx.strokeStyle = `rgba(220, 220, 220, ${alpha.toFixed(3)})`;
    ctx.stroke();
  }

  if (!still && stormSplashes.length) {
    for (let i = stormSplashes.length - 1; i >= 0; i--) {
      const sp = stormSplashes[i];
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.vy += 120 * dt;
      sp.life -= dt * 3.6;
      if (sp.life <= 0) {
        stormSplashes.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(215, 215, 215, ${(sp.life * 0.26).toFixed(3)})`;
      ctx.fillRect(sp.x, sp.y, 1.3, 1.3);
    }
  }
}

function animateStorm(now) {
  stormRaf = 0;
  if (noMotion() || document.hidden) return;
  paintStorm(now, false);
  stormRaf = requestAnimationFrame(animateStorm);
}

function syncStormLoop() {
  if (noMotion() || document.hidden) {
    if (stormRaf) {
      cancelAnimationFrame(stormRaf);
      stormRaf = 0;
    }
    stormLast = 0;
  } else if (!stormRaf && stormCanvas) {
    stormLast = performance.now();
    stormRaf = requestAnimationFrame(animateStorm);
  }
}

/* Keyboard Easter Egg: typing "d1xample" sweeps a silver sheen + lightning */
const pulseBeam = document.querySelector(".pulse-beam");
let keyBuffer = "";
document.addEventListener("keydown", event => {
  if (noMotion() || !pulseBeam || event.ctrlKey || event.metaKey || event.altKey) return;
  const active = document.activeElement;
  if (active && (active.matches("input, textarea, select") || active.isContentEditable)) return;
  if (event.key.length !== 1) return;
  keyBuffer = (keyBuffer + event.key.toLowerCase()).slice(-8);
  if (keyBuffer === "d1xample") {
    keyBuffer = "";
    pulseBeam.classList.remove("is-sweeping");
    void pulseBeam.offsetWidth;
    pulseBeam.classList.add("is-sweeping");
    triggerLightning();
  }
});

/* Copy-to-Clipboard for Handle Rows */
const copyTimers = new WeakMap();
document.addEventListener("click", async event => {
  const button = event.target.closest(".copy-action");
  const text = button?.dataset.copyText;
  if (!button || !text) return;
  let copied = false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
    } catch {
      // Fallback below.
    }
  }
  if (!copied) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.cssText = "position:fixed;opacity:0;pointer-events:none;";
    document.body.append(area);
    area.focus({ preventScroll: true });
    area.select();
    area.setSelectionRange(0, text.length);
    try {
      copied = document.execCommand("copy");
    } catch {
      copied = false;
    }
    area.remove();
  }
  button.textContent = copied ? "Скопировано" : text;
  clearTimeout(copyTimers.get(button));
  copyTimers.set(button, setTimeout(() => { button.textContent = "Копировать"; }, 1600));
});

/* Brand Glitch Scramble ("d1xample" <-> "error") */
const brandLink = document.querySelector(".mast .brand");
const brandSpan = brandLink?.querySelector("span");
const brandMark = brandLink?.querySelector(".brand-mark");
const brandEyeIris = brandMark?.querySelector(".eye-iris");
let brandLoopTimer = 0;
let brandStepTimer = 0;
let brandActive = false;

let eyeGazeRaf = 0;
let eyeGazeX = 0;
let eyeGazeY = 0;

function resetEyeGaze() {
  if (eyeGazeRaf) {
    cancelAnimationFrame(eyeGazeRaf);
    eyeGazeRaf = 0;
  }
  if (!brandEyeIris) return;
  brandEyeIris.style.removeProperty("--look-x");
  brandEyeIris.style.removeProperty("--look-y");
}

function paintEyeGaze() {
  eyeGazeRaf = 0;
  if (!brandEyeIris || !brandMark || noMotion() || document.hidden) return;
  const rect = brandMark.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dx = eyeGazeX - (rect.left + rect.width / 2);
  const dy = eyeGazeY - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy);
  if (!dist) return;
  const reach = Math.min(1, dist / 240);
  const lx = (dx / dist) * 2.4 * reach;
  const ly = (dy / dist) * 1.1 * reach;
  brandEyeIris.style.setProperty("--look-x", lx.toFixed(2) + "px");
  brandEyeIris.style.setProperty("--look-y", ly.toFixed(2) + "px");
}

if (brandEyeIris) {
  addEventListener("pointermove", event => {
    if (noMotion() || document.hidden) return;
    eyeGazeX = event.clientX;
    eyeGazeY = event.clientY;
    if (!eyeGazeRaf) eyeGazeRaf = requestAnimationFrame(paintEyeGaze);
  }, { passive: true });
  document.addEventListener("pointerleave", resetEyeGaze);
}

if (brandLink && brandSpan) {
  brandLink.setAttribute("aria-label", "d1xample");
  brandSpan.setAttribute("aria-hidden", "true");
  brandSpan.setAttribute("data-text", "d1xample");
}

function setBrandText(text, glitching) {
  if (!brandSpan) return;
  brandSpan.textContent = text;
  brandSpan.setAttribute("data-text", text);
  brandSpan.classList.toggle("is-glitching", Boolean(glitching));
  brandMark?.classList.toggle("is-glitching", Boolean(glitching));
}

function stopBrandGlitch() {
  clearTimeout(brandLoopTimer);
  clearTimeout(brandStepTimer);
  brandLoopTimer = 0;
  brandStepTimer = 0;
  brandActive = false;
  setBrandText("d1xample", false);
  resetEyeGaze();
}

function runBrandGlitch() {
  if (!brandSpan || brandActive || noMotion() || document.hidden) return;
  brandActive = true;
  const fromWord = "d1xample";
  const toWord = "error";
  const pool = "d1xampleerror0";
  const frames = [];

  // Phase 1: mix letters of d1xample and error into "error"
  for (let s = 1; s <= 8; s++) {
    const progress = s / 8;
    const len = Math.round(fromWord.length + (toWord.length - fromWord.length) * progress);
    let out = "";
    for (let i = 0; i < len; i++) {
      if (i < toWord.length && Math.random() < progress * 0.85) {
        out += toWord[i];
      } else if (i < fromWord.length && Math.random() < (1 - progress) * 0.5) {
        out += fromWord[i];
      } else {
        out += pool[Math.floor(Math.random() * pool.length)];
      }
    }
    frames.push({ text: out, ms: 46 });
  }

  // Phase 2: hold "error" with brief twitch
  frames.push({ text: "error", ms: 200 });
  frames.push({ text: "erx0r", ms: 55 });
  frames.push({ text: "error", ms: 210 });

  // Phase 3: mix letters back into "d1xample"
  for (let s = 1; s <= 9; s++) {
    const progress = s / 9;
    const locked = Math.floor(progress * fromWord.length);
    const len = Math.round(toWord.length + (fromWord.length - toWord.length) * Math.min(1, progress * 1.15));
    let out = "";
    for (let i = 0; i < len; i++) {
      if (i < locked) {
        out += fromWord[i];
      } else {
        out += pool[Math.floor(Math.random() * pool.length)];
      }
    }
    frames.push({ text: out, ms: 44 });
  }
  frames.push({ text: fromWord, ms: 0 });

  let idx = 0;
  function tick() {
    if (noMotion() || document.hidden) {
      stopBrandGlitch();
      return;
    }
    const frame = frames[idx++];
    const done = idx >= frames.length;
    setBrandText(frame.text, !done);
    if (done) {
      brandActive = false;
      scheduleBrandGlitch(2800 + Math.random() * 2000);
    } else {
      brandStepTimer = setTimeout(tick, frame.ms);
    }
  }
  tick();
}

function scheduleBrandGlitch(delay) {
  clearTimeout(brandLoopTimer);
  if (noMotion() || document.hidden || !brandSpan) return;
  brandLoopTimer = setTimeout(runBrandGlitch, delay);
}

function syncBrandGlitch() {
  if (noMotion() || document.hidden) {
    stopBrandGlitch();
  } else if (!brandActive && !brandLoopTimer && brandSpan) {
    scheduleBrandGlitch(1400);
  }
}

brandLink?.addEventListener("pointerenter", () => {
  if (!noMotion() && !brandActive) {
    clearTimeout(brandLoopTimer);
    runBrandGlitch();
  }
});

applyMotionSetting();
