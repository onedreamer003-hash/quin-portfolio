const canvas = document.getElementById("lineField");
const ctx = canvas.getContext("2d");
const revealItems = document.querySelectorAll(".reveal");
const filterButtons = document.querySelectorAll("[data-filter].filter-button");
const categoryLinks = document.querySelectorAll(".chapter-row [data-filter]");
const workCards = document.querySelectorAll(".work-card");
const parallaxItems = document.querySelectorAll("[data-depth]");
const hero = document.querySelector(".hero");
const lightbox = document.getElementById("lightbox");
const lightboxClose = lightbox.querySelector(".lightbox-close");
const siteMusic = document.getElementById("siteMusic");
const musicPlayer = document.querySelector(".music-player");
const musicToggle = document.querySelector(".music-toggle");
const musicStatus = document.getElementById("musicStatus");
const skillsTrack = document.querySelector(".skills-track");
const backToTop = document.querySelector(".back-to-top");

let width = 0;
let height = 0;
let dpr = 1;
let lines = [];
let pointer = { x: 0.5, y: 0.5 };
let scrollRatio = 0;
let heroRatio = 0;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

if (skillsTrack && !reducedMotion) {
  const skillsGroup = skillsTrack.querySelector(".skills-group");
  const skillsClone = skillsGroup.cloneNode(true);
  skillsClone.setAttribute("aria-hidden", "true");
  skillsTrack.appendChild(skillsClone);
}

function resizeCanvas() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  createLines();
  updateScrollState();
}

function createLines() {
  const isMobile = width < 720;
  const count = isMobile ? 24 : 48;
  lines = Array.from({ length: count }, (_, index) => ({
    x: Math.random() * width,
    y: Math.random() * height,
    length: 46 + Math.random() * (isMobile ? 80 : 150),
    angle: -0.65 + Math.random() * 1.3,
    speed: 0.08 + Math.random() * 0.22,
    phase: Math.random() * Math.PI * 2,
    alpha: 0.05 + Math.random() * 0.11,
    tint: index % 5,
  }));
}

function lineColor(line, alpha) {
  const colors = [
    `rgba(111, 143, 162, ${alpha})`,
    `rgba(140, 162, 148, ${alpha})`,
    `rgba(212, 135, 115, ${alpha})`,
    `rgba(181, 166, 197, ${alpha})`,
    `rgba(48, 55, 58, ${alpha})`,
  ];
  return colors[line.tint];
}

function draw(now = 0) {
  ctx.clearRect(0, 0, width, height);

  lines.forEach((line) => {
    const drift = reducedMotion ? 0 : Math.sin(now * 0.00042 + line.phase) * 24;
    const pointerDriftX = (pointer.x - 0.5) * 42;
    const pointerDriftY = (pointer.y - 0.5) * 28;
    const scrollDrift = scrollRatio * 120 * line.speed;
    const x = (line.x + drift + scrollDrift + pointerDriftX + width) % width;
    const y = (line.y + drift * 0.3 + pointerDriftY + height) % height;
    const endX = x + Math.cos(line.angle) * line.length;
    const endY = y + Math.sin(line.angle) * line.length;
    const gradient = ctx.createLinearGradient(x, y, endX, endY);

    gradient.addColorStop(0, lineColor(line, 0));
    gradient.addColorStop(0.55, lineColor(line, line.alpha));
    gradient.addColorStop(1, lineColor(line, 0));

    ctx.strokeStyle = gradient;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    if (!reducedMotion && line.tint === 2) {
      ctx.fillStyle = lineColor(line, line.alpha * 1.6);
      ctx.beginPath();
      ctx.arc(endX, endY, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  if (!reducedMotion) window.requestAnimationFrame(draw);
}

function updateScrollState() {
  const max = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
  const heroMax = Math.max(hero.offsetHeight - window.innerHeight * 0.2, 1);
  scrollRatio = window.scrollY / max;
  heroRatio = Math.min(window.scrollY / heroMax, 1);
  document.documentElement.style.setProperty("--story-progress", heroRatio.toFixed(3));
  if (backToTop) backToTop.classList.toggle("is-visible", window.scrollY > 600);
  updateParallax();
}

function updateParallax() {
  const x = pointer.x - 0.5;
  const y = pointer.y - 0.5;

  parallaxItems.forEach((item) => {
    const depth = Number(item.dataset.depth || 0.12);
    const moveX = x * depth * 70;
    const moveY = y * depth * 50 - heroRatio * depth * 110;
    item.style.setProperty("--px", `${moveX.toFixed(2)}px`);
    item.style.setProperty("--py", `${moveY.toFixed(2)}px`);
    item.style.translate = "var(--px) var(--py)";
  });
}

function filterWorks(filter) {
  filterButtons.forEach((button) => {
    button.classList.toggle("is-active", button.dataset.filter === filter);
  });

  workCards.forEach((card) => {
    const visible =
      filter === "all" ||
      card.dataset.category === filter ||
      (filter === "cover-poster" && ["cover", "poster"].includes(card.dataset.category));
    card.classList.toggle("is-hidden", !visible);
  });
}

function closeLightbox() {
  lightbox.classList.remove("is-open");
  lightbox.setAttribute("aria-hidden", "true");
  document.body.style.overflow = "";
}

function updateMusicPlayer() {
  if (!siteMusic || !musicPlayer || !musicToggle || !musicStatus) return;

  const isPlaying = !siteMusic.paused;
  musicPlayer.classList.toggle("is-playing", isPlaying);
  musicToggle.setAttribute("aria-pressed", String(isPlaying));
  musicToggle.setAttribute("aria-label", isPlaying ? "Pause music" : "Play music");
  musicStatus.textContent = isPlaying ? "Playing" : "Paused";
}

function playSiteMusic() {
  if (!siteMusic) return Promise.resolve();
  siteMusic.loop = true;
  if (!siteMusic.paused) {
    updateMusicPlayer();
    return Promise.resolve();
  }

  siteMusic.volume = 0.7;
  if (musicStatus) musicStatus.textContent = "Loading";
  return siteMusic.play().then(updateMusicPlayer).catch(() => {
    window.addEventListener("click", playSiteMusic, { once: true });
    window.addEventListener("keydown", playSiteMusic, { once: true });
    window.addEventListener("scroll", playSiteMusic, { once: true, passive: true });
    updateMusicPlayer();
    if (musicStatus) musicStatus.textContent = "Tap to play";
  });
}

function playMusicOnFirstScroll() {
  playSiteMusic();
}

const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.14 }
);

revealItems.forEach((item) => observer.observe(item));

filterButtons.forEach((button) => {
  button.addEventListener("click", () => filterWorks(button.dataset.filter));
});

categoryLinks.forEach((link) => {
  link.addEventListener("click", () => filterWorks(link.dataset.filter));
});

lightboxClose.addEventListener("click", closeLightbox);
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) closeLightbox();
});

if (musicToggle && siteMusic) {
  musicToggle.addEventListener("click", () => {
    if (siteMusic.paused) {
      playSiteMusic();
    } else {
      siteMusic.pause();
      updateMusicPlayer();
    }
  });

  siteMusic.addEventListener("play", updateMusicPlayer);
  siteMusic.addEventListener("pause", updateMusicPlayer);
  siteMusic.addEventListener("canplay", updateMusicPlayer);
  siteMusic.addEventListener("error", () => {
    if (musicStatus) musicStatus.textContent = siteMusic.error?.code === 4 ? "Unsupported audio" : "Audio error";
  });
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && lightbox.classList.contains("is-open")) closeLightbox();
});

window.addEventListener(
  "pointermove",
  (event) => {
    pointer = {
      x: event.clientX / Math.max(width, 1),
      y: event.clientY / Math.max(height, 1),
    };
    updateParallax();
  },
  { passive: true }
);

window.addEventListener("wheel", playMusicOnFirstScroll, { once: true, passive: true });
window.addEventListener("touchstart", playMusicOnFirstScroll, { once: true, passive: true });
window.addEventListener("scroll", playMusicOnFirstScroll, { once: true, passive: true });
window.addEventListener("scroll", updateScrollState, { passive: true });
window.addEventListener("resize", resizeCanvas, { passive: true });

resizeCanvas();
updateMusicPlayer();
playSiteMusic();
draw();
