/* ------------------------------------------------------------
   The Himalayan Project — Unified Scroll Reveal & Stitch Interactions
   ------------------------------------------------------------ */

(() => {
  /* ============================================================
     1. Scroll-Linked 192-Frame Product Reveal Engine
     ============================================================ */
  const FRAME_COUNT = 192;
  const FRAME_PREFIX = "frames/ezgif-frame-";
  const FRAME_EXT = ".jpg?v=clean";
  const LERP_FACTOR = 0.13;
  const AUTOPLAY_DURATION_MS = 10500;
  const CONCURRENT_LOADS = 8;

  const canvas = document.getElementById("frame-canvas");
  const ctx = canvas.getContext("2d", { alpha: false });
  const stage = document.getElementById("reveal-stage");
  const brandStory = document.getElementById("brand-story");
  const header = document.getElementById("site-header");
  const mobileDrawer = document.getElementById("header-mobile-drawer");
  const mobileToggle = document.getElementById("header-mobile-toggle");
  const progressBar = document.getElementById("scroll-progress-bar");
  const scrollCue = document.getElementById("scroll-cue");
  const frameCounter = document.getElementById("frame-counter");
  const preloader = document.getElementById("preloader");
  const preloaderFill = document.getElementById("preloader-fill");
  const preloaderPercent = document.getElementById("preloader-percent");
  const preloaderBar = preloader.querySelector(".preloader-bar");
  const beats = Array.from(document.querySelectorAll(".story-beat"));
  const chapterDots = Array.from(document.querySelectorAll(".chapter-dot"));
  const autoplayBtn = document.getElementById("autoplay-btn");
  const autoplayIcon = document.getElementById("autoplay-icon");
  const autoplayLabel = document.getElementById("autoplay-label");
  const replayBtn = document.getElementById("replay-btn");

  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const images = new Array(FRAME_COUNT);
  const loaded = new Array(FRAME_COUNT).fill(false);

  let loadedCount = 0;
  let targetFrame = 0;
  let currentFrame = 0;
  let renderedFrame = -1;
  let targetProgress = 0;
  let currentProgress = 0;
  let isAutoPlaying = false;
  let autoPlayStartTime = 0;
  let autoPlayStartScroll = 0;

  function frameUrl(index) {
    const num = String(index + 1).padStart(3, "0");
    return `${FRAME_PREFIX}${num}${FRAME_EXT}`;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || window.innerWidth;
    const height = canvas.clientHeight || window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderedFrame = -1;
    drawFrame(Math.round(currentFrame));
  }

  function findNearestLoaded(index) {
    if (loaded[index]) return index;
    for (let offset = 1; offset < FRAME_COUNT; offset++) {
      const prev = index - offset;
      const next = index + offset;
      if (prev >= 0 && loaded[prev]) return prev;
      if (next < FRAME_COUNT && loaded[next]) return next;
    }
    return -1;
  }

  function drawFrame(index) {
    const safeIdx = Math.max(0, Math.min(FRAME_COUNT - 1, index));
    const drawIdx = findNearestLoaded(safeIdx);
    if (drawIdx === -1) return;

    const img = images[drawIdx];
    const cw = canvas.clientWidth || window.innerWidth;
    const ch = canvas.clientHeight || window.innerHeight;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    if (!iw || !ih) return;

    const scale = Math.max(cw / iw, ch / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    const dx = (cw - drawW) * 0.5;
    const dy = (ch - drawH) * 0.5;

    ctx.fillStyle = "#1d150c";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, drawW, drawH);
    renderedFrame = drawIdx;
  }

  function getScrollBounds() {
    const stageTop = stage.offsetTop;
    const maxScroll = Math.max(1, stage.offsetHeight - window.innerHeight);
    return { stageTop, maxScroll };
  }

  function computeScrollProgress() {
    const { stageTop, maxScroll } = getScrollBounds();
    const raw = (window.scrollY - stageTop) / maxScroll;
    return Math.max(0, Math.min(1, raw));
  }

  function scrollToProgress(progress, smooth = true) {
    const { stageTop, maxScroll } = getScrollBounds();
    const y = stageTop + Math.max(0, Math.min(1, progress)) * maxScroll;
    window.scrollTo({
      top: y,
      behavior: smooth ? "smooth" : "auto",
    });
  }

  function updatePreloader() {
    const pct = Math.round((loadedCount / FRAME_COUNT) * 100);
    preloaderFill.style.width = `${pct}%`;
    preloaderPercent.textContent = `${pct}%`;
    preloaderBar.setAttribute("aria-valuenow", String(pct));

    if (loaded[0] && renderedFrame === -1) {
      drawFrame(0);
    }

    if (loadedCount >= Math.min(FRAME_COUNT, 36) && !preloader.classList.contains("is-hidden")) {
      setTimeout(() => {
        preloader.classList.add("is-hidden");
      }, 220);
    }
  }

  function buildLoadOrder() {
    const order = [];
    const seen = new Set();
    const add = (i) => {
      if (i >= 0 && i < FRAME_COUNT && !seen.has(i)) {
        seen.add(i);
        order.push(i);
      }
    };

    add(0);
    add(FRAME_COUNT - 1);
    for (let i = 0; i < FRAME_COUNT; i += 8) add(i);
    for (let i = 4; i < FRAME_COUNT; i += 8) add(i);
    for (let i = 0; i < FRAME_COUNT; i++) add(i);
    return order;
  }

  function preloadFrames() {
    const queue = buildLoadOrder();
    let cursor = 0;

    function loadNext() {
      if (cursor >= queue.length) return;
      const idx = queue[cursor++];
      const img = new Image();
      img.decoding = "async";
      img.src = frameUrl(idx);
      images[idx] = img;

      const onDone = () => {
        if (img.naturalWidth > 0) {
          loaded[idx] = true;
        }
        loadedCount++;
        updatePreloader();
        if (Math.round(currentFrame) === idx && loaded[idx]) {
          drawFrame(idx);
        }
        loadNext();
      };

      img.addEventListener("load", onDone, { once: true });
      img.addEventListener("error", onDone, { once: true });
    }

    for (let w = 0; w < CONCURRENT_LOADS; w++) {
      loadNext();
    }
  }

  function updateBeats(progress) {
    let activeDotIndex = 0;

    beats.forEach((beat, idx) => {
      const start = parseFloat(beat.dataset.start);
      const end = parseFloat(beat.dataset.end);
      const fadeZone = Math.min(0.06, (end - start) * 0.28);

      let opacity = 0;
      if (progress >= start && progress <= end) {
        if (idx === 0 && progress < start + fadeZone) {
          opacity = 1;
        } else if (idx === beats.length - 1 && progress > end - fadeZone) {
          opacity = 1;
        } else if (progress < start + fadeZone) {
          opacity = (progress - start) / fadeZone;
        } else if (progress > end - fadeZone) {
          opacity = (end - progress) / fadeZone;
        } else {
          opacity = 1;
        }
      }

      const clamped = Math.max(0, Math.min(1, opacity));
      const translateY = (1 - clamped) * 24;
      const isSide = beat.classList.contains("beat-left") || beat.classList.contains("beat-right");
      const baseTransform =
        isSide && window.innerWidth > 960
          ? `translate3d(0, calc(-50% + ${translateY.toFixed(1)}px), 0)`
          : `translate3d(0, ${translateY.toFixed(1)}px, 0)`;

      beat.style.opacity = clamped.toFixed(3);
      beat.style.transform = baseTransform;
      beat.classList.toggle("is-active", clamped > 0.35);

      if (progress >= start - 0.04) {
        activeDotIndex = idx;
      }
    });

    chapterDots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx === activeDotIndex);
    });
  }

  function stopAutoPlay() {
    if (!isAutoPlaying) return;
    isAutoPlaying = false;
    document.documentElement.classList.remove("is-autoplaying");
    autoplayIcon.textContent = "▶";
    autoplayLabel.textContent = "Auto Play";
  }

  function startAutoPlay(fromBeginning = false) {
    const { stageTop, maxScroll } = getScrollBounds();
    document.documentElement.classList.add("is-autoplaying");
    if (fromBeginning || computeScrollProgress() >= 0.985) {
      window.scrollTo({ top: stageTop, behavior: "auto" });
      currentProgress = 0;
      targetProgress = 0;
      currentFrame = 0;
      targetFrame = 0;
    }

    isAutoPlaying = true;
    autoPlayStartTime = performance.now();
    autoPlayStartScroll = Math.max(0, Math.min(maxScroll, window.scrollY - stageTop));
    autoplayIcon.textContent = "❚❚";
    autoplayLabel.textContent = "Pause";
  }

  function updateHeaderTheme() {
    const headerOffset = header.offsetHeight || 76;
    const isLight = brandStory
      ? brandStory.getBoundingClientRect().top <= headerOffset + 24
      : false;
    header.classList.toggle("is-scrolled", window.scrollY > 40 && !isLight);
    header.classList.toggle("is-light-mode", isLight);
    if (mobileDrawer) {
      mobileDrawer.classList.toggle("is-light-mode", isLight);
    }
  }

  function tick(now) {
    if (isAutoPlaying) {
      const { stageTop, maxScroll } = getScrollBounds();
      const remainingFraction = Math.max(0.01, 1 - autoPlayStartScroll / maxScroll);
      const duration = Math.max(1200, AUTOPLAY_DURATION_MS * remainingFraction);
      const elapsed = now - autoPlayStartTime;
      const t = Math.min(1, elapsed / duration);
      const eased = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      const nextOffset = autoPlayStartScroll + (maxScroll - autoPlayStartScroll) * eased;
      window.scrollTo({ top: stageTop + nextOffset, behavior: "auto" });

      if (t >= 1) {
        stopAutoPlay();
      }
    }

    targetProgress = computeScrollProgress();
    targetFrame = targetProgress * (FRAME_COUNT - 1);

    if (prefersReducedMotion) {
      currentProgress = targetProgress;
      currentFrame = targetFrame;
    } else {
      currentProgress += (targetProgress - currentProgress) * LERP_FACTOR;
      currentFrame += (targetFrame - currentFrame) * LERP_FACTOR;
    }

    const frameIdx = Math.round(currentFrame);
    if (frameIdx !== renderedFrame) {
      drawFrame(frameIdx);
    }

    // Whole-page progress indicator along header hairline
    const docScrollMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const overallPct = Math.max(0, Math.min(100, (window.scrollY / docScrollMax) * 100));
    progressBar.style.width = `${overallPct.toFixed(2)}%`;

    frameCounter.textContent = `${String(frameIdx + 1).padStart(3, "0")} / ${FRAME_COUNT}`;
    scrollCue.classList.toggle("is-hidden", targetProgress > 0.06);

    updateHeaderTheme();
    updateBeats(currentProgress);

    requestAnimationFrame(tick);
  }

  ["wheel", "touchstart", "keydown"].forEach((evt) => {
    window.addEventListener(evt, stopAutoPlay, { passive: true });
  });

  autoplayBtn.addEventListener("click", () => {
    if (isAutoPlaying) {
      stopAutoPlay();
    } else {
      startAutoPlay(false);
    }
  });

  replayBtn.addEventListener("click", () => {
    startAutoPlay(true);
  });

  chapterDots.forEach((dot) => {
    dot.addEventListener("click", () => {
      stopAutoPlay();
      scrollToProgress(parseFloat(dot.dataset.target), true);
    });
  });

  document.querySelectorAll("[data-jump]").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      stopAutoPlay();
      scrollToProgress(parseFloat(link.dataset.jump), true);
      if (mobileDrawer) {
        mobileDrawer.hidden = true;
        mobileToggle.setAttribute("aria-expanded", "false");
      }
    });
  });

  /* Mobile Header Menu Toggle */
  if (mobileToggle && mobileDrawer) {
    mobileToggle.addEventListener("click", () => {
      const willOpen = mobileDrawer.hidden;
      mobileDrawer.hidden = !willOpen;
      mobileToggle.setAttribute("aria-expanded", String(willOpen));
    });
    mobileDrawer.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        mobileDrawer.hidden = true;
        mobileToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  window.addEventListener("resize", resizeCanvas);

  /* ============================================================
     2. Stitch Section Interactions (Preserved Verbatim)
     ============================================================ */

  // Product Gallery Switching (with smooth cross-fade + caption update)
  const mainImg = document.getElementById("main-product-image");
  const galleryCaption = document.getElementById("gallery-caption");
  const thumbs = document.querySelectorAll(".gallery-thumb");
  if (mainImg && thumbs.length) {
    thumbs.forEach((thumb) => {
      thumb.addEventListener("click", () => {
        const nextSrc = thumb.getAttribute("data-gallery-src");
        const nextAlt = thumb.getAttribute("data-gallery-alt");
        const nextCap = thumb.getAttribute("data-gallery-caption");
        if (nextSrc && mainImg.getAttribute("src") !== nextSrc) {
          mainImg.style.opacity = "0.25";
          setTimeout(() => {
            mainImg.src = nextSrc;
            if (nextAlt) mainImg.alt = nextAlt;
            if (galleryCaption && nextCap) galleryCaption.textContent = nextCap;
            mainImg.style.opacity = "1";
          }, 150);
        }
        thumbs.forEach((t) => {
          t.classList.remove("border-2", "border-light-primary");
          t.classList.add("border", "border-light-outline-variant");
        });
        thumb.classList.remove("border", "border-light-outline-variant");
        thumb.classList.add("border-2", "border-light-primary");
      });
    });
  }

  // Subtle Staggered Scroll-In Reveals for Stitch Sections
  const revealSections = Array.from(document.querySelectorAll("[data-reveal-section]"));
  if (revealSections.length && "IntersectionObserver" in window && !prefersReducedMotion) {
    revealSections.forEach((section) => {
      const items = section.querySelectorAll("article, .grid > div");
      items.forEach((el, i) => {
        if (!el.closest("#product-showcase .gallery-thumb")) {
          el.classList.add("reveal-item");
          el.style.setProperty("--reveal-delay", `${Math.min(i, 5) * 70}ms`);
        }
      });
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
    );

    revealSections.forEach((sec) => observer.observe(sec));
  } else {
    revealSections.forEach((sec) => sec.classList.add("is-revealed"));
  }

  // Newsletter Form
  const newsletterForm = document.getElementById("newsletter-form");
  if (newsletterForm) {
    newsletterForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const feedback = document.getElementById("newsletter-feedback");
      const email = document.getElementById("newsletter-email");
      if (feedback) feedback.hidden = false;
      if (email) email.value = "";
    });
  }

  // Recipe Modal
  const recipes = {
    dal: {
      meta: "25 Mins · Serves 4",
      title: "Pahadi Dal Tadka",
      image: "assets/photos/yellow-dal-tadka.webp",
      alt: "Pahadi Dal Tadka finished with sizzling Badri Cow Ghee",
      body: "Slow-simmered mountain lentils finished with a fragrant tempering of Badri Cow Ghee, cumin, and crushed garlic.",
      steps: [
        "Simmer soaked split black or yellow lentils with turmeric and salt until tender.",
        "Warm 2 tablespoons of Badri Cow Ghee in a small tadka pan.",
        "Add cumin seeds, dried red chillies, and crushed garlic until aromatic, then pour over the hot dal.",
      ],
    },
    roti: {
      meta: "15 Mins · Everyday",
      title: "Phulka with Ghee & Gud",
      image: "assets/photos/traditional-food-flatbread.webp",
      alt: "Warm ghee-brushed flatbread served with traditional Himalayan thali",
      body: "A timeless mountain-home comfort: warm whole-wheat rotis brushed with melted Badri Cow Ghee and served with jaggery.",
      steps: [
        "Knead soft whole-wheat dough and rest for 15 minutes.",
        "Cook thin rotis on a hot iron tawa and puff directly over the flame.",
        "Brush generously with Badri Cow Ghee while hot and serve alongside crushed cane jaggery.",
      ],
    },
    paratha: {
      meta: "35 Mins · Festive",
      title: "Flaky Ajwain Paratha",
      image: "assets/photos/parathas-rotis-ghee.webp",
      alt: "Flaky ajwain parathas glistening with golden Badri Cow Ghee",
      body: "Crisp layered flatbreads enriched with Badri Cow Ghee and toasted carom seeds.",
      steps: [
        "Roll out whole-wheat dough, spread 1 teaspoon of Badri Cow Ghee, sprinkle ajwain and salt, and pleat into a spiral.",
        "Roll gently into a round paratha and cook on a medium-hot tawa.",
        "Spoon Badri Cow Ghee along the edges until golden and flaky.",
      ],
    },
  };

  const recipeModal = document.getElementById("recipe-modal");
  const closeRecipeBtn = document.getElementById("close-recipe-btn");
  if (recipeModal) {
    document.querySelectorAll(".open-recipe-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const data = recipes[btn.getAttribute("data-recipe")];
        if (!data) return;
        const modalImg = document.getElementById("recipe-modal-image");
        if (modalImg) {
          modalImg.src = data.image;
          modalImg.alt = data.alt;
        }
        document.getElementById("recipe-modal-meta").textContent = data.meta;
        document.getElementById("recipe-modal-title").textContent = data.title;
        document.getElementById("recipe-modal-body").textContent = data.body;
        document.getElementById("recipe-modal-steps").innerHTML = data.steps
          .map((s) => `<li>${s}</li>`)
          .join("");
        recipeModal.hidden = false;
      });
    });

    if (closeRecipeBtn) {
      closeRecipeBtn.addEventListener("click", () => {
        recipeModal.hidden = true;
      });
    }

    recipeModal.addEventListener("click", (e) => {
      if (e.target === recipeModal) recipeModal.hidden = true;
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && !recipeModal.hidden) {
        recipeModal.hidden = true;
      }
    });
  }

  // Initialize Scroll Reveal Engine
  resizeCanvas();
  preloadFrames();
  requestAnimationFrame(tick);
})();
