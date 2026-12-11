import { appUrl, categories, projects } from "./projects.js";
import { studentNim } from "./profile.js";
import { playSound, setSoundEnabled, soundAvailable, soundEnabled } from "./sound.js";

const exhibition = document.querySelector("#exhibition");
const workspace = document.querySelector("#workspace");
const list = document.querySelector("#project-list");
const filters = [...document.querySelectorAll(".filters button")];
const status = document.querySelector("#filter-status");
const back = document.querySelector("#workspace-back");
const direct = document.querySelector("#workspace-direct");
const heading = document.querySelector("#workspace-heading");
const stage = document.querySelector("#app-stage");
const feedback = document.querySelector("#frame-feedback");
const frameStatus = document.querySelector("#frame-status");
const retry = document.querySelector("#frame-retry");
const skip = document.querySelector(".skip");
const cards = new Map();
const quickLinks = new Map();
const studioLaunch = document.querySelector("#studio-launch");
const featuredLaunch = document.querySelector("#featured-launch");
const featuredStatus = document.querySelector("#featured-status");
const soundToggle = document.querySelector("#sound-toggle");
const soundLabel = document.querySelector("#sound-label");

function renderSoundControl() {
  if (!soundAvailable()) {
    soundToggle.disabled = true;
    soundToggle.setAttribute("aria-label", "Suara situs tidak tersedia di browser ini");
    soundToggle.title = "Suara situs tidak tersedia";
    soundLabel.textContent = "Suara tidak tersedia";
    return;
  }
  const isOn = soundEnabled();
  soundToggle.setAttribute("aria-pressed", String(isOn));
  soundToggle.setAttribute("aria-label", isOn ? "Matikan suara situs" : "Aktifkan suara situs");
  soundToggle.title = isOn ? "Suara situs aktif" : "Suara situs mati";
  soundLabel.textContent = isOn ? "Suara aktif" : "Suara mati";
}

renderSoundControl();
soundToggle.addEventListener("click", async () => {
  await setSoundEnabled(!soundEnabled());
  renderSoundControl();
  if (soundEnabled()) playSound("press");
});

let currentProject;
let currentFilter;
let currentOrigin;
let featuredIndex = 0;
let frame;
let slowTimer;
let feedbackTimer;

const nim = document.querySelector("#student-nim");
if (studentNim) {
  nim.textContent = `NIM ${studentNim}`;
  nim.hidden = false;
}

for (const [category, label] of Object.entries(categories)) {
  const count = projects.filter(project => project.category === category).length;
  const stat = document.createElement("li");
  const total = document.createElement("strong");
  total.textContent = count;
  stat.append(total, " " + label);
  document.querySelector("#project-stats").append(stat);
}

for (const project of projects) {
  const card = document.createElement("li");
  card.className = project.wide ? "project wide" : "project";
  card.dataset.project = project.id;
  card.innerHTML = `
    <div class="project-print">
      <img src="/assets/prints/${project.number}.svg" width="800" height="500" loading="lazy" decoding="async" alt="">
    </div>
    <div class="project-copy">
      <p class="project-meta"><span class="project-no">${project.number}</span><span>${categories[project.category]}</span></p>
      <h3>${project.title}</h3>
      ${project.simulation ? '<p class="simulation">Simulasi offline</p>' : ""}
      <div><a id="launch-${project.id}" class="project-link" data-launch aria-label="${project.simulation ? "Buka simulasi" : "Buka aplikasi"} ${project.title}">
        ${project.simulation ? "Buka simulasi" : "Buka aplikasi"} <span aria-hidden="true">↗</span>
      </a></div>
    </div>`;
  cards.set(project.id, { card, link: card.querySelector("a") });
  list.append(card);

  const quickItem = document.createElement("li");
  const quickLink = document.createElement("a");
  quickLink.id = `quick-${project.id}`;
  quickLink.dataset.launch = "";
  quickLink.textContent = project.number;
  quickLink.setAttribute("aria-label", `${project.number} ${project.title}${project.simulation ? " · Simulasi offline" : ""}`);
  quickItem.append(quickLink);
  document.querySelector("#quick-links").append(quickItem);
  quickLinks.set(project.id, quickLink);
}

function pageUrl(category, project) {
  const query = new URLSearchParams();
  if (category !== "semua") query.set("kategori", category);
  if (project) query.set("app", project.id);
  return "/" + (query.size ? "?" + query : "") + (project ? "" : "#proyek");
}

function renderFeatured(announce = false) {
  const project = projects[featuredIndex];
  const position = `${project.number} / ${String(projects.length).padStart(2, "0")}`;
  const action = project.simulation ? "Buka simulasi" : "Buka aplikasi";
  document.querySelector("#featured-art").src = `/assets/prints/${project.number}.svg`;
  document.querySelector("#featured-position").textContent = position;
  document.querySelector("#featured-category").textContent = categories[project.category];
  document.querySelector("#featured-project").textContent = project.title;
  document.querySelector("#featured-description").textContent = project.description;
  document.querySelector("#featured-simulation").hidden = !project.simulation;
  featuredLaunch.textContent = action;
  featuredLaunch.setAttribute("aria-label", `${action} ${project.title}`);
  featuredLaunch.href = pageUrl(currentFilter, project);
  studioLaunch.href = featuredLaunch.href;
  studioLaunch.setAttribute("aria-label", `Buka Studio · ${project.title}${project.simulation ? " · Simulasi offline" : ""}`);
  if (announce) featuredStatus.textContent = `${project.title}, proyek ${featuredIndex + 1} dari ${projects.length}`;
}

for (const [id, offset] of [["featured-prev", -1], ["featured-next", 1]]) {
  document.querySelector(`#${id}`).addEventListener("click", () => {
    featuredIndex = (featuredIndex + offset + projects.length) % projects.length;
    renderFeatured(true);
    playSound("carousel");
  });
}

function renderFilter(category) {
  currentFilter = category;
  const all = category === "semua";
  filters.forEach(button => button.setAttribute("aria-pressed", String(button.dataset.category === category)));
  list.classList.toggle("is-filtered", !all);
  let count = 0;
  for (const project of projects) {
    const { card, link } = cards.get(project.id);
    card.hidden = !(all || project.category === category);
    link.href = pageUrl(category, project);
    quickLinks.get(project.id).href = link.href;
    if (!card.hidden) count++;
  }
  status.textContent = `${count} proyek · ${categories[category] ?? "Semua kategori"}`;
  renderFeatured();
}

function removeFrame() {
  clearTimeout(slowTimer);
  clearTimeout(feedbackTimer);
  frame?.remove();
  frame = undefined;
}

function mountFrame(project) {
  removeFrame();
  frameStatus.textContent = "Memuat aplikasi…";
  feedback.hidden = false;
  retry.hidden = true;
  stage.setAttribute("aria-busy", "true");

  const next = document.createElement("iframe");
  next.title = project.title;
  next.allow = "camera 'none'; microphone 'none'";
  frame = next;

  function failed() {
    if (frame !== next) return;
    clearTimeout(slowTimer);
    stage.removeAttribute("aria-busy");
    frameStatus.textContent = "Aplikasi tidak dapat dimuat.";
    feedback.hidden = false;
    retry.hidden = false;
    next.hidden = true;
    feedbackTimer = setTimeout(() => {
      if (frame === next) playSound("error");
    }, 190);
  }

  next.addEventListener("error", failed);
  next.addEventListener("load", () => {
    if (frame !== next) return;
    const loaded = next.contentDocument;
    if (!loaded) return failed();
    if (loaded.URL === "about:blank") return;
    const navigation = next.contentWindow.performance.getEntriesByType("navigation")[0];
    if (navigation?.responseStatus >= 400) return failed();
    clearTimeout(slowTimer);
    feedback.hidden = true;
    stage.removeAttribute("aria-busy");
    if (!["tts", "webamp", "snake", "tetris"].includes(project.id)) {
      feedbackTimer = setTimeout(() => {
        if (frame === next) playSound("success");
      }, 190);
    }
  });

  slowTimer = setTimeout(() => {
    frameStatus.textContent = "Masih memuat. Kamu juga bisa membuka aplikasi di tab baru.";
  }, 6500);
  next.src = appUrl(project);
  stage.prepend(next);
}

function render({ focus = false, restore, traversing = false } = {}) {
  const query = new URLSearchParams(location.search);
  const requestedCategory = query.get("kategori");
  const category = Object.hasOwn(categories, requestedCategory) ? requestedCategory : "semua";
  const project = projects.find(item => item.id === query.get("app"));
  const previous = currentProject;
  const previousOrigin = currentOrigin;
  if (currentFilter !== category) renderFilter(category);
  currentProject = project;
  currentOrigin = project ? history.state?.origin : undefined;

  exhibition.hidden = Boolean(project);
  workspace.hidden = !project;
  document.body.classList.toggle("workspace-mode", Boolean(project));
  skip.href = project ? "#workspace-heading" : "#utama";
  document.title = project
    ? `${project.title} | Studio Multimedia · Indera Nata Raharja`
    : "Indera Nata Raharja | Portofolio Praktikum Multimedia";

  if (project) {
    back.href = pageUrl(category);
    direct.href = appUrl(project);
    document.querySelector("#workspace-meta").textContent = `${project.number} · ${categories[project.category]}`;
    document.querySelector("#workspace-title").textContent = project.title;
    document.querySelector("#workspace-simulation").hidden = !project.simulation;
    if (previous !== project) {
      scrollTo(0, 0);
      if (currentOrigin === "random-project") playSound("random");
      else if (currentOrigin?.startsWith("quick-")) playSound("quick");
      else playSound("open");
      mountFrame(project);
      if (focus || previous) heading.focus({ preventScroll: true });
    }
    return;
  }

  if (previous) {
    removeFrame();
    playSound("close");
  }
  if (previous || restore) {
    const saved = restore ?? { projectId: previous.id, origin: previousOrigin };
    const entry = cards.get(saved.projectId);
    const target = document.getElementById(saved.origin ?? "") ??
      (entry && !entry.card.hidden ? entry.link : document.querySelector("#proyek"));
    if (traversing) {
      requestAnimationFrame(() => {
        if (!currentProject && currentFilter === category) target.focus();
      });
    } else {
      target.focus();
    }
  }
}

for (const button of filters) {
  button.addEventListener("click", () => {
    if (currentFilter === button.dataset.category) return;
    history.pushState(null, "", pageUrl(button.dataset.category));
    render();
    playSound("filter");
  });
}

function followLocally(event) {
  return !event.defaultPrevented && event.button === 0 &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function launch(url, origin) {
  history.pushState({ origin }, "", url);
  render({ focus: true });
}

exhibition.addEventListener("click", event => {
  const link = event.target.closest("[data-launch]");
  if (!link || !followLocally(event)) return;
  event.preventDefault();
  launch(link.href, link.id);
});

document.querySelector("#random-project").addEventListener("click", event => {
  const project = projects[Math.floor(Math.random() * projects.length)];
  launch(pageUrl(currentFilter, project), event.currentTarget.id);
});

back.addEventListener("click", event => {
  if (!followLocally(event)) return;
  event.preventDefault();
  const restore = { projectId: currentProject?.id, origin: currentOrigin };
  history.pushState({ restore }, "", back.href);
  render({ restore });
});

retry.addEventListener("click", () => {
  if (currentProject) {
    playSound("press");
    heading.focus({ preventScroll: true });
    mountFrame(currentProject);
  }
});

addEventListener("popstate", () => render({ focus: true, restore: history.state?.restore, traversing: true }));
render();

exhibition.addEventListener("click", event => {
  if (event.target.closest(".site-header a, .hero-action, .site-footer a")) {
    playSound("press");
  }
});

const hoverDevice = matchMedia("(hover: hover) and (pointer: fine)");
list.addEventListener("pointerover", event => {
  if (!hoverDevice.matches || event.pointerType !== "mouse") return;
  const card = event.target.closest(".project");
  if (card && !card.contains(event.relatedTarget)) playSound("hover");
});

const print = document.querySelector(".hero-print");
const plates = [...print.querySelectorAll(".plate")];
const motion = matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");
print.addEventListener("pointermove", event => {
  if (!motion.matches || event.pointerType === "touch") return;
  const bounds = print.getBoundingClientRect();
  const x = (event.clientX - bounds.left) / bounds.width - .5;
  const y = (event.clientY - bounds.top) / bounds.height - .5;
  plates.forEach((plate, index) => {
    const distance = [-14, 19, 9][index];
    plate.style.setProperty("--plate-x", `${x * distance}px`);
    plate.style.setProperty("--plate-y", `${y * distance}px`);
  });
});
print.addEventListener("pointerleave", () => {
  plates.forEach(plate => {
    plate.style.removeProperty("--plate-x");
    plate.style.removeProperty("--plate-y");
  });
});

if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.animate([{ opacity: .76, transform: "translateY(6px)" }, { opacity: 1, transform: "none" }],
        { duration: 220, easing: "ease-out" });
      observer.unobserve(entry.target);
    }
  }, { threshold: .16 });
  for (const { card } of cards.values()) observer.observe(card.querySelector(".project-print"));
}

