const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
document.documentElement.classList.add("js");

function selectFrame(frames, position, exposeActive = false) {
  frames.forEach((frame, index) => {
    const selected = index === position;
    frame.classList.toggle("is-current", selected);
    if (exposeActive) frame.setAttribute("aria-hidden", String(!selected));
  });
}

function setupHero(hero) {
  const frames = [...hero.querySelectorAll("[data-hero-frame]")];
  if (frames.length < 2) return;

  const mobile = window.matchMedia("(max-width: 40rem), (hover: none) and (pointer: coarse)");
  const desktopSceneDuration = 4300 / frames.length;
  const mobileSceneDuration = 2500;
  const minimumVisibility = 0.45;
  let active = 0;
  let inView = false;
  let completedPass = false;
  let timer;

  function syncPlayback() {
    window.clearTimeout(timer);
    if (!inView || document.hidden || reducedMotion.matches) return;
    if (!mobile.matches && completedPass && active === 0) return;

    const nextIndex = (active + 1) % frames.length;
    const next = frames[nextIndex];
    next.loading = "eager";
    timer = window.setTimeout(() => {
      // Give a slow image another interval before moving past it.
      if (next.complete) {
        active = nextIndex;
        if (next.naturalWidth > 0) selectFrame(frames, active);
        if (active === 0) completedPass = true;
      }
      syncPlayback();
    }, mobile.matches ? mobileSceneDuration : desktopSceneDuration);
  }

  const observer = new IntersectionObserver(([entry]) => {
    inView = entry.intersectionRatio >= minimumVisibility;
    syncPlayback();
  }, { threshold: minimumVisibility });
  observer.observe(hero);

  reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
      active = 0;
      selectFrame(frames, active);
    }
    syncPlayback();
  });
  mobile.addEventListener("change", syncPlayback);
  document.addEventListener("visibilitychange", syncPlayback);
}

function setupGallery(gallery) {
  const frames = [...gallery.querySelectorAll("[data-gallery-slide]")];
  const buttons = [...gallery.querySelectorAll("[data-gallery-button]")];
  const controls = gallery.querySelector("[data-gallery-controls]");
  const count = gallery.querySelector("[data-gallery-count]");
  if (!controls || !count || !buttons.length || frames.length !== buttons.length) return;

  const format = (value) => String(value).padStart(2, "0");
  buttons.forEach((button, index) => {
    button.addEventListener("click", () => {
      selectFrame(frames, index, true);
      buttons.forEach((item, current) => item.setAttribute("aria-pressed", String(current === index)));
      count.textContent = `${format(index + 1)} / ${format(frames.length)}`;
    });
  });
  controls.hidden = false;
  count.hidden = false;
}

function setupChapter(chapter) {
  const steps = [...chapter.querySelectorAll("[data-chapter-step]")];
  const media = chapter.querySelector("[data-chapter-media]");
  const photos = steps.map((step) => step.querySelector(".chapter-photo"));
  if (!media || !steps.length || photos.some((photo) => !photo)) return;

  const wideScreen = window.matchMedia("(min-width: 64rem)");
  let frames;
  let observer;

  function sync() {
    observer?.disconnect();
    const canPin = wideScreen.matches && !reducedMotion.matches;
    chapter.classList.toggle("is-pinned", canPin);
    media.hidden = !canPin;
    if (!canPin) return;

    if (!frames) {
      frames = photos.map((photo) => {
        const frame = photo.cloneNode();
        frame.className = "chapter-frame";
        frame.alt = "";
        return frame;
      });
      selectFrame(frames, 0);
      media.replaceChildren(...frames);
    }

    const center = Math.floor(window.innerHeight / 2);
    observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) selectFrame(frames, steps.indexOf(entry.target));
      }
    }, { rootMargin: `-${center}px 0px -${center - 2}px 0px` });
    steps.forEach((step) => observer.observe(step));
  }

  wideScreen.addEventListener("change", sync);
  reducedMotion.addEventListener("change", sync);
  window.addEventListener("resize", sync, { passive: true });
  sync();
}

function setupFloatingAction(hero, contact, action) {
  let heroVisible = true;
  let contactVisible = false;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === hero) heroVisible = entry.isIntersecting;
      if (entry.target === contact) contactVisible = entry.isIntersecting;
    }
    const visible = !heroVisible && !contactVisible;
    action.classList.toggle("is-visible", visible);
    action.inert = !visible;
  });
  action.inert = true;
  action.hidden = false;
  observer.observe(hero);
  observer.observe(contact);
}

window.hallmarkSlots = (images) => {
  for (const slot of document.querySelectorAll("[data-slot]")) {
    const asset = images[slot.dataset.slot];
    const image = slot.querySelector("img");
    if (!asset || !image) continue;
    image.src = typeof asset === "string" ? asset : asset.src;
    image.alt = asset.alt ?? slot.dataset.alt;
  }
};

document.querySelectorAll("[data-gallery]").forEach(setupGallery);

function openLinkedPriceCategory() {
  const category = document.getElementById(window.location.hash.slice(1));
  if (!category?.matches("[data-price-category]:not([open])")) return;
  category.open = true;
  window.requestAnimationFrame(() => category.scrollIntoView({ block: "start" }));
}

window.addEventListener("hashchange", openLinkedPriceCategory);
openLinkedPriceCategory();

if ("IntersectionObserver" in window) {
  const hero = document.querySelector("[data-hero]");
  const contact = document.querySelector("#kontakty");
  const action = document.querySelector("[data-floating-action]");
  if (hero) setupHero(hero);
  if (hero && contact && action) setupFloatingAction(hero, contact, action);
  document.querySelectorAll("[data-chapter]").forEach(setupChapter);

  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-in");
      reveal.unobserve(entry.target);
    }
  }, { rootMargin: "0px 0px -5% 0px" });
  document.querySelectorAll("[data-reveal]").forEach((element) => {
    element.classList.add("will-reveal");
    reveal.observe(element);
  });
}
