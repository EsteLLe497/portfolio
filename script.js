document.body.classList.add("page-ready");
const nav = document.querySelector(".global-nav");
const toggle = nav.querySelector(".menu-toggle");
const setMenu = (open) => toggle.setAttribute("aria-expanded", String(open));
toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && toggle.getAttribute("aria-expanded") === "true") {
    setMenu(false);
    toggle.focus();
  }
});

const filters = document.querySelectorAll("[data-year]");
for (const button of filters) {
  button.addEventListener("click", () => {
    for (const filter of filters) filter.setAttribute("aria-pressed", String(button === filter));
    for (const group of document.querySelectorAll("[data-grade]")) {
      group.hidden = button.dataset.year !== "all" && group.dataset.grade !== button.dataset.year;
    }
  });
}

const links = nav.querySelectorAll("a");
const sectionObserver = new IntersectionObserver((entries) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const activeLink = document.querySelector(`.global-nav a[href="#${entry.target.id}"]`);
    if (!activeLink) continue;
    links.forEach((link) => link.classList.toggle("is-active", link === activeLink));
  }
}, {
  rootMargin: "-42% 0px -48%",
  threshold: 0,
});

for (const section of document.querySelectorAll("main > section[id]")) {
  sectionObserver.observe(section);
}


const hobbyOpenButtons = document.querySelectorAll("[data-hobby-open]");
let hobbyOpener;
const hobbyModals = [...document.querySelectorAll("#fishing-modal, #nazotoki-modal, #travel-modal, #sports-modal")];

for (const modal of hobbyModals) {
  const album = modal.querySelector(".hobby-photo-grid");
  const photos = [...album.querySelectorAll("figure")];
  const thumbs = document.createElement("div");
  thumbs.className = "hobby-thumbs";
  thumbs.setAttribute("role", "group");
  thumbs.setAttribute("aria-label", "写真を選択");
  photos.forEach((photo, index) => {
    const image = photo.querySelector("img");
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", `${index + 1}枚目　${image.alt}`);
    button.setAttribute("aria-pressed", String(index === 0));
    button.append(image.cloneNode(), String(index + 1).padStart(2, "0"));
    photo.hidden = index !== 0;
    button.addEventListener("click", () => {
      photos.forEach((item, i) => {
        item.hidden = i !== index;
        thumbs.children[i].setAttribute("aria-pressed", String(i === index));
      });
    });
    thumbs.append(button);
  });
  album.append(thumbs);
}

const closeHobbyModals = () => {
  for (const modal of hobbyModals) {
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
  }
  document.body.classList.remove("modal-open");
  hobbyOpener?.focus({ preventScroll: true });
  hobbyOpener = null;
};

for (const button of hobbyOpenButtons) {
  button.addEventListener("click", () => {
    const modal = document.querySelector(`#${button.dataset.hobbyOpen}-modal`);
    if (!modal) return;
    closeHobbyModals();
    hobbyOpener = button;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    modal.querySelector(".hobby-modal-panel").scrollTop = 0;
    modal.querySelector("[data-hobby-close].modal-close").focus({ preventScroll: true });
  });
}

for (const button of document.querySelectorAll("[data-hobby-close]")) {
  button.addEventListener("click", closeHobbyModals);
}

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  if (!hobbyModals.some((modal) => modal.classList.contains("is-open"))) return;
  closeHobbyModals();
});

const workOpenButtons = document.querySelectorAll("[data-work-open]");
const workModals = [...document.querySelectorAll(".work-modal[id$='-modal']")].filter((modal) => {
  return modal.querySelector(".work-slide");
});

const addSwipeNavigation = (surface, navigate) => {
  let start;
  let suppressClickUntil = 0;

  surface.addEventListener("touchstart", (event) => {
    start = event.touches.length === 1 && !event.target.closest("video, button, a")
      ? event.touches[0] : null;
  }, { passive: true });
  surface.addEventListener("touchcancel", () => { start = null; }, { passive: true });
  surface.addEventListener("touchend", (event) => {
    if (!start || event.touches.length) {
      start = null;
      return;
    }
    const end = [...event.changedTouches].find((touch) => touch.identifier === start.identifier);
    const dx = end ? end.clientX - start.clientX : 0;
    const dy = end ? end.clientY - start.clientY : 0;
    start = null;
    // A horizontal swipe changes the slide instead of triggering image zoom.
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.35) return;
    if (event.cancelable) event.preventDefault();
    suppressClickUntil = performance.now() + 350;
    navigate(dx < 0 ? 1 : -1);
  });
  surface.addEventListener("click", (event) => {
    if (event.detail === 0 || performance.now() >= suppressClickUntil) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);
};

const setupWorkModal = (workModal) => {
  const workKey = workModal.id.replace("-modal", "");
  const openButtons = [...workOpenButtons].filter((button) => button.dataset.workOpen === workKey);
  const slides = [...workModal.querySelectorAll(".work-slide")];
  const closeButtons = workModal.querySelectorAll("[data-work-close]");
  const prevButton = workModal.querySelector("[data-slide-prev]");
  const nextButton = workModal.querySelector("[data-slide-next]");
  const jumpButtons = workModal.querySelectorAll("[data-slide-jump]");
  const imageLightbox = workModal.querySelector(".image-lightbox");
  const imageLightboxImage = imageLightbox?.querySelector("img");
  let currentSlide = 0;
  let zoomTrigger;

  const stopVideos = () => {
    for (const video of workModal.querySelectorAll("video")) {
      video.pause();
    }
  };

  const showSlide = (index) => {
    currentSlide = (index + slides.length) % slides.length;
    stopVideos();
    slides.forEach((slide, slideIndex) => {
      slide.classList.toggle("is-active", slideIndex === currentSlide);
    });
  };

  const openImageLightbox = (image) => {
    if (!imageLightbox || !imageLightboxImage || !image) return;
    const comparison = image.closest(".cloth-comparison");
    if (comparison) {
      imageLightboxImage.after(comparison.cloneNode(true));
    } else {
      imageLightboxImage.src = image.currentSrc || image.src;
      imageLightboxImage.alt = image.alt;
    }
    imageLightbox.classList.add("is-open");
    imageLightbox.setAttribute("aria-hidden", "false");
    panel.inert = true;
    imageLightbox.querySelector(".image-lightbox-close").focus();
  };

  const closeImageLightbox = () => {
    if (!imageLightbox || !imageLightboxImage) return;
    panel.inert = false;
    if (imageLightbox.classList.contains("is-open")) {
      (zoomTrigger || nextButton).focus({ preventScroll: true });
      zoomTrigger = null;
    }
    imageLightbox.classList.remove("is-open");
    imageLightbox.setAttribute("aria-hidden", "true");
    imageLightbox.querySelector(".cloth-comparison")?.remove();
    imageLightboxImage.removeAttribute("src");
    imageLightboxImage.alt = "";
  };

  const panel = workModal.querySelector(".work-modal-panel");
  const tabs = panel.querySelectorAll("[data-page]");
  for (const demo of panel.querySelectorAll(".editor-demo")) {
    const video = demo.querySelector("video");
    for (const cue of demo.querySelectorAll("[data-cue]")) {
      cue.addEventListener("click", () => {
        video.currentTime = Number(cue.dataset.cue);
        video.play().catch(() => video.focus());
      });
    }
  }
  const examples = [...panel.querySelectorAll(".implementation")];
  if (examples.length) {
    const view = document.createElement("div");
    view.dataset.view = "code";
    view.append(...examples);
    panel.append(view);
  }
  const changePage = (page) => {
    stopVideos();
    for (const tab of tabs) tab.setAttribute("aria-pressed", String(tab.dataset.page === page));
    for (const view of panel.querySelectorAll("[data-view]")) view.hidden = view.dataset.view !== page;
    if (page === "code") examples[0].open = true;
    panel.scrollTop = 0;
  };
  for (const tab of tabs) tab.addEventListener("click", () => changePage(tab.dataset.page));
  for (const shot of panel.querySelectorAll(".scene-shot button")) {
    shot.addEventListener("click", () => {
      zoomTrigger = shot;
      openImageLightbox(shot.querySelector("img"));
    });
  }
  panel.querySelector("[data-fish-tech]")?.addEventListener("click", () => {
    changePage("tech");
    panel.querySelector('[data-page="tech"]').focus({ preventScroll: true });
  });
  panel.querySelectorAll(':is([data-view="cloth"], [data-view="tech"]) .read-source').forEach((button, index) => {
    button.addEventListener("click", () => {
      changePage("code");
      examples.forEach((example, i) => example.open = i === index);
      const summary = examples[index].querySelector("summary");
      summary.focus({ preventScroll: true });
      summary.scrollIntoView({ block: "start", behavior: "instant" });
    });
  });

  let opener;
  const openModal = (event) => {
    opener = event.currentTarget;
    workModal.classList.add("is-open");
    workModal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");
    changePage("overview");
    showSlide(0);
    panel.scrollTop = 0;
    panel.querySelector(".modal-close").focus({ preventScroll: true });
  };

  const closeModal = () => {
    workModal.classList.remove("is-open");
    workModal.setAttribute("aria-hidden", "true");
    document.body.classList.remove("modal-open");
    closeImageLightbox();
    stopVideos();
    requestAnimationFrame(() => opener?.focus({ preventScroll: true }));
  };

  for (const button of openButtons) {
    button.addEventListener("click", openModal);
  }

  for (const button of closeButtons) {
    button.addEventListener("click", closeModal);
  }

  prevButton?.addEventListener("click", () => showSlide(currentSlide - 1));
  nextButton?.addEventListener("click", () => showSlide(currentSlide + 1));
  const stage = workModal.querySelector("[data-slide-stage]");
  if (stage && slides.length > 1) {
    addSwipeNavigation(stage, (direction) => showSlide(currentSlide + direction));
  }
  for (const slide of slides) {
    if (!(slide instanceof HTMLImageElement)) continue;
    slide.addEventListener("click", () => openImageLightbox(slide));
  }
  for (const button of jumpButtons) {
    button.addEventListener("click", () => {
      const targetSlide = Number(button.dataset.slideJump);
      showSlide(targetSlide);
      if (slides[targetSlide] instanceof HTMLImageElement) {
        openImageLightbox(slides[targetSlide]);
      }
    });
  }
  for (const button of workModal.querySelectorAll("[data-lightbox-close]")) {
    button.addEventListener("click", closeImageLightbox);
  }

  document.addEventListener("keydown", (event) => {
    if (!workModal.classList.contains("is-open")) return;
    if (event.key === "Escape" && imageLightbox?.classList.contains("is-open")) {
      closeImageLightbox();
      return;
    }
    if (event.key === "Escape") closeModal();
    if (panel.querySelector(".overview").hidden || imageLightbox?.classList.contains("is-open") || event.target.matches("video")) return;
    if (event.key === "ArrowLeft") showSlide(currentSlide - 1);
    if (event.key === "ArrowRight") showSlide(currentSlide + 1);
  });
};

for (const workModal of workModals) {
  setupWorkModal(workModal);
}

// Limit keyboard navigation to the open dialog, including enlarged images.
const modalState = new MutationObserver(() => {
  const active = document.body.classList.contains("modal-open");
  nav.inert = active;
  document.querySelector("main").inert = active;
});
modalState.observe(document.body, { attributes: true, attributeFilter: ["class"] });
