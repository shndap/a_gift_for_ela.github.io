const memories = [
  {
    title: "First bookstore moment",
    hint: "A quiet beginning",
    text: "Before anything had a name, something in the room had already shifted toward you.",
  },
  {
    title: "First date",
    hint: "A door opening",
    text: "There are meetings that feel ordinary and meetings that quietly rearrange the future. That one did.",
  },
  {
    title: "First museum",
    hint: "Soft wonder",
    text: "Even a room full of art felt secondary compared to getting to discover it beside you.",
  },
  {
    title: "First late-night call",
    hint: "2 a.m. honesty",
    text: "Somewhere between tired voices and long pauses, comfort stopped feeling temporary.",
  },
  {
    title: "First shared sadness",
    hint: "Staying anyway",
    text: "Not every memory is bright. Some matter because they proved tenderness could survive difficult days.",
  },
  {
    title: "First comfort",
    hint: "A safe place",
    text: "You made reassurance feel simple, like your heart knew how to lower the volume of the world.",
  },
  {
    title: "First dream together",
    hint: "A home in outline",
    text: "Imagining a future with you never felt theatrical. It felt strangely practical, like a place I could actually live in.",
  },
  {
    title: "First future plan",
    hint: "Choosing the same sky",
    text: "It was the first time tomorrow sounded less like pressure and more like a promise.",
  },
];

const keepsakes = [
  "movie tickets",
  "flowers",
  "train tickets",
  "books",
  "cat stickers",
  "moon charms",
  "small notes",
  "soft mornings",
];

const memoryGrid = document.getElementById("memoryGrid");
const memoryPanel = document.getElementById("memoryPanel");
const audioToggle = document.getElementById("audioToggle");
const replayButton = document.getElementById("replayButton");
const letterEnvelope = document.getElementById("letterEnvelope");
const letterCopy = document.getElementById("letterCopy");
const cursorGlow = document.querySelector(".cursor-glow");
const starfield = document.getElementById("starfield");
const dustLayer = document.getElementById("dustLayer");
const keepsakesRoot = document.getElementById("keepsakes");
const revealElements = document.querySelectorAll(".reveal");
const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

let activeStar = null;
let audioStarted = false;
let audioPlaying = false;
let audioContext;
let masterGain;
let noiseSource;
let drones = [];

function buildStarfield() {
  const starCount = window.innerWidth < 700 ? 70 : 130;
  const dustCount = window.innerWidth < 700 ? 26 : 42;

  starfield.innerHTML = "";
  dustLayer.innerHTML = "";

  for (let index = 0; index < starCount; index += 1) {
    const star = document.createElement("span");
    const size = Math.random() * 2.8 + 1;
    star.className = "star";
    star.style.width = `${size}px`;
    star.style.height = `${size}px`;
    star.style.top = `${Math.random() * 100}%`;
    star.style.left = `${Math.random() * 100}%`;
    star.style.animationDuration = `${Math.random() * 5 + 3}s`;
    star.style.animationDelay = `${Math.random() * 4}s`;
    starfield.appendChild(star);
  }

  for (let index = 0; index < dustCount; index += 1) {
    const dust = document.createElement("span");
    dust.className = "dust";
    dust.style.top = `${Math.random() * 100 + 10}%`;
    dust.style.left = `${Math.random() * 100}%`;
    dust.style.animationDuration = `${Math.random() * 16 + 12}s`;
    dust.style.animationDelay = `${Math.random() * 6}s`;
    dustLayer.appendChild(dust);
  }
}

function buildMemories() {
  memories.forEach((memory, index) => {
    const button = document.createElement("button");
    button.className = "memory-star";
    button.type = "button";
    button.innerHTML = `<strong>${memory.title}</strong><span>${memory.hint}</span>`;
    button.addEventListener("click", () => openMemory(index, button));
    memoryGrid.appendChild(button);
  });
}

function openMemory(index, element) {
  if (activeStar) {
    activeStar.classList.remove("is-active");
  }

  activeStar = element;
  activeStar.classList.add("is-active");

  const memory = memories[index];
  memoryPanel.innerHTML = `
    <p class="memory-kicker">Memory ${String(index + 1).padStart(2, "0")}</p>
    <h3>${memory.title}</h3>
    <p>${memory.text}</p>
  `;
}

function buildKeepsakes() {
  keepsakes.forEach((label, index) => {
    const item = document.createElement("span");
    item.className = "keepsake";
    item.textContent = label;
    item.style.left = `${6 + (index % 4) * 22}%`;
    item.style.top = `${index < 4 ? 18 : 58}%`;
    item.style.animationDelay = `${index * -1.2}s`;
    keepsakesRoot.appendChild(item);
  });
}

function setupReveal() {
  if (!("IntersectionObserver" in window) || prefersReducedMotion) {
    revealElements.forEach((element) => element.classList.add("is-visible"));
    return;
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
    { threshold: 0.18 }
  );

  revealElements.forEach((element) => observer.observe(element));
}

function setupCursorGlow() {
  if (window.matchMedia("(pointer: coarse)").matches) {
    return;
  }

  window.addEventListener("mousemove", (event) => {
    cursorGlow.style.opacity = "1";
    cursorGlow.style.left = `${event.clientX}px`;
    cursorGlow.style.top = `${event.clientY}px`;
  });

  window.addEventListener("mouseleave", () => {
    cursorGlow.style.opacity = "0";
  });
}

function buildAudio() {
  audioContext = new window.AudioContext();
  masterGain = audioContext.createGain();
  masterGain.gain.value = 0.045;
  masterGain.connect(audioContext.destination);

  const lowpass = audioContext.createBiquadFilter();
  lowpass.type = "lowpass";
  lowpass.frequency.value = 900;
  lowpass.Q.value = 0.6;
  lowpass.connect(masterGain);

  drones = [196, 293.66].map((frequency, index) => {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = index === 0 ? "triangle" : "sine";
    oscillator.frequency.value = frequency;
    gain.gain.value = index === 0 ? 0.04 : 0.022;
    oscillator.connect(gain);
    gain.connect(lowpass);
    oscillator.start();
    return { oscillator, gain };
  });

  const lfo = audioContext.createOscillator();
  const lfoGain = audioContext.createGain();
  lfo.type = "sine";
  lfo.frequency.value = 0.07;
  lfoGain.gain.value = 0.012;
  lfo.connect(lfoGain);
  drones.forEach(({ gain }) => lfoGain.connect(gain.gain));
  lfo.start();

  const buffer = audioContext.createBuffer(1, audioContext.sampleRate * 3, audioContext.sampleRate);
  const channel = buffer.getChannelData(0);

  for (let index = 0; index < channel.length; index += 1) {
    channel[index] = (Math.random() * 2 - 1) * 0.16;
  }

  noiseSource = audioContext.createBufferSource();
  noiseSource.buffer = buffer;
  noiseSource.loop = true;

  const noiseFilter = audioContext.createBiquadFilter();
  noiseFilter.type = "bandpass";
  noiseFilter.frequency.value = 1800;
  noiseFilter.Q.value = 0.18;

  const noiseGain = audioContext.createGain();
  noiseGain.gain.value = 0.01;

  noiseSource.connect(noiseFilter);
  noiseFilter.connect(noiseGain);
  noiseGain.connect(masterGain);
  noiseSource.start();
}

async function toggleAudio() {
  if (!window.AudioContext) {
    audioToggle.textContent = "Audio unsupported";
    audioToggle.disabled = true;
    return;
  }

  if (!audioStarted) {
    buildAudio();
    audioStarted = true;
    audioPlaying = true;

    if (audioContext.state === "suspended") {
      await audioContext.resume();
    }

    audioToggle.textContent = "Pause ambience";
    audioToggle.classList.add("is-active");
    audioToggle.setAttribute("aria-pressed", "true");
    return;
  }

  if (!audioPlaying) {
    await audioContext.resume();
    audioPlaying = true;
    audioToggle.textContent = "Pause ambience";
    audioToggle.classList.add("is-active");
    audioToggle.setAttribute("aria-pressed", "true");
    return;
  }

  await audioContext.suspend();
  audioPlaying = false;
  audioToggle.textContent = "Start ambience";
  audioToggle.classList.remove("is-active");
  audioToggle.setAttribute("aria-pressed", "false");
}

function setupReplay() {
  replayButton.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? "auto" : "smooth" });
    if (activeStar) {
      activeStar.classList.remove("is-active");
      activeStar = null;
    }
    memoryPanel.innerHTML = `
      <p class="memory-kicker">Select a star</p>
      <h3>Our firsts are still glowing.</h3>
      <p>
        The smallest moments keep becoming proof that love can be soft, real, and patient
        all at once.
      </p>
    `;

    if (letterEnvelope && letterCopy) {
      letterEnvelope.classList.remove("is-open");
      letterEnvelope.setAttribute("aria-expanded", "false");
      letterCopy.classList.remove("is-awake");
      letterCopy.innerHTML = `
        <p class="memory-kicker">Open the note</p>
        <h3>For the nights when life feels too loud.</h3>
        <p>
          I hope you always remember this: loving you never felt like escaping reality. It
          felt like finally finding a reality worth staying gentle for.
        </p>
      `;
    }
  });
}

function setupLetterScene() {
  if (!letterEnvelope || !letterCopy) {
    return;
  }

  letterEnvelope.addEventListener("click", () => {
    const isOpen = letterEnvelope.classList.toggle("is-open");
    letterEnvelope.setAttribute("aria-expanded", String(isOpen));
    letterCopy.classList.toggle("is-awake", isOpen);

    letterCopy.innerHTML = isOpen
      ? `
        <p class="memory-kicker">A note for your heart</p>
        <h3>If life gets heavy, come back to this.</h3>
        <p>
          You are still the person I would choose in the quietest room, on the hardest day,
          and in every soft little future we have not even reached yet.
        </p>
      `
      : `
        <p class="memory-kicker">Open the note</p>
        <h3>For the nights when life feels too loud.</h3>
        <p>
          I hope you always remember this: loving you never felt like escaping reality. It
          felt like finally finding a reality worth staying gentle for.
        </p>
      `;
  });
}

function setupParallax() {
  if (window.matchMedia("(pointer: coarse)").matches || prefersReducedMotion) {
    return;
  }

  const moon = document.querySelector(".moon");
  const catMoon = document.querySelector(".cat-moon");

  window.addEventListener("mousemove", (event) => {
    const x = (event.clientX / window.innerWidth - 0.5) * 10;
    const y = (event.clientY / window.innerHeight - 0.5) * 10;

    if (moon) {
      moon.style.transform = `translate(${x * 0.45}px, ${y * 0.45}px)`;
    }

    if (catMoon) {
      catMoon.style.transform = `translateX(calc(-50% + ${x * 0.35}px)) translateY(${y * 0.25}px)`;
    }
  });
}

function init() {
  buildStarfield();
  buildMemories();
  buildKeepsakes();
  setupReveal();
  setupCursorGlow();
  setupReplay();
  setupLetterScene();
  setupParallax();

  audioToggle.addEventListener("click", toggleAudio);
  window.addEventListener("resize", buildStarfield);
}

init();
