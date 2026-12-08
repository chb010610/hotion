/* Hotion Cable — interactions */
(function () {
  "use strict";

  /* ---------- Mobile nav ---------- */
  const toggle = document.querySelector(".nav-toggle");
  const nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => nav.classList.toggle("open"));
    nav.querySelectorAll("a").forEach((a) =>
      a.addEventListener("click", () => nav.classList.remove("open"))
    );
  }

  /* ---------- Back to top ---------- */
  const toTop = document.querySelector(".to-top");
  if (toTop) {
    window.addEventListener("scroll", () => {
      toTop.classList.toggle("show", window.scrollY > 500);
    });
    toTop.addEventListener("click", () =>
      window.scrollTo({ top: 0, behavior: "smooth" })
    );
  }

  /* ---------- Count-up numbers (0 → target) ---------- */
  function runCount(el) {
    const raw = el.getAttribute("data-count"); // e.g. "120" or "500"
    const target = parseInt(raw, 10);
    const suffix = el.getAttribute("data-suffix") || "";
    if (isNaN(target)) return;
    const dur = 3000;
    const start = performance.now();
    function tick(now) {
      const p = Math.min((now - start) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      const val = Math.round(target * eased);
      el.textContent = val.toLocaleString("en-US") + suffix;
      if (p < 1) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  const counters = document.querySelectorAll("[data-count]");
  if ("IntersectionObserver" in window && counters.length) {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            runCount(e.target);
            io.unobserve(e.target);
          }
        });
      },
      { threshold: 0.4 }
    );
    counters.forEach((c) => io.observe(c));
  } else {
    counters.forEach(runCount);
  }

  /* ---------- Hover "show full image" preview ---------- */
  let previewEl = null;
  function ensurePreview() {
    if (!previewEl) {
      previewEl = document.createElement("div");
      previewEl.className = "preview-pop";
      previewEl.innerHTML = "<img alt=''>";
      document.body.appendChild(previewEl);
    }
    return previewEl;
  }
  document.querySelectorAll("[data-preview]").forEach((el) => {
    el.addEventListener("mouseenter", (e) => {
      if (el.classList.contains("playing")) return;
      const src = el.getAttribute("data-preview") || el.querySelector("img")?.src;
      if (!src) return;
      const pop = ensurePreview();
      pop.querySelector("img").src = src;
      pop.classList.add("show");
    });
    el.addEventListener("mousemove", (e) => {
      if (!previewEl || !previewEl.classList.contains("show")) return;
      const x = Math.min(e.clientX + 20, window.innerWidth - 470);
      const y = Math.min(e.clientY, window.innerHeight - 240);
      previewEl.style.left = x + "px";
      previewEl.style.top = y + "px";
    });
    el.addEventListener("mouseleave", () => previewEl?.classList.remove("show"));
  });

  /* ---------- Certificates: continuous scroll, pauses on hover ---------- */
  let renderCerts = null;
  const certTrack = document.querySelector(".certs__track");
  if (certTrack) {
    const certBox = certTrack.closest(".certs") || certTrack.parentElement;
    const prev = document.querySelector(".certs__nav.prev");
    const next = document.querySelector(".certs__nav.next");
    const dotsWrap = document.querySelector(".certs__dots");
    const SPEED = 30;              // px / second
    let baseCount = 0;             // unique cards
    let stepPx = 0;                // one card + gap
    let setWidth = 0;              // one full set incl. trailing gap
    let offset = 0;                // current scroll offset (px)
    let hovered = false;
    let tween = null;
    let raf = 0;
    let lastT = 0;

    const gapPx = () => {
      const cs = getComputedStyle(certTrack);
      return parseFloat(cs.columnGap || cs.gap) || 0;
    };

    function measure() {
      const first = certTrack.children[0];
      if (!first) return;
      stepPx = first.getBoundingClientRect().width + gapPx();
      setWidth = stepPx * baseCount;
      offset = setWidth ? offset % setWidth : 0;
    }

    function paint() {
      certTrack.style.transform = "translate3d(" + -offset + "px,0,0)";
    }

    function activeCard() {
      return stepPx ? Math.round(offset / stepPx) % baseCount : 0;
    }

    function renderDots() {
      if (!dotsWrap) return;
      dotsWrap.innerHTML = "";
      const total = baseCount || certTrack.children.length;
      for (let i = 0; i < total; i++) {
        const b = document.createElement("button");
        b.setAttribute("aria-label", "certificate " + (i + 1));
        if (i === activeCard()) b.classList.add("active");
        b.addEventListener("click", () => jumpTo(i * stepPx));
        dotsWrap.appendChild(b);
      }
    }

    function syncDots() {
      if (!dotsWrap) return;
      const a = activeCard();
      [...dotsWrap.children].forEach((d, di) =>
        d.classList.toggle("active", di === a)
      );
    }

    function jumpTo(target) {
      if (!setWidth) return;
      const from = offset;
      let to = target;
      const half = setWidth / 2;
      while (to - from > half) to -= setWidth;
      while (from - to > half) to += setWidth;
      tween = { from, to, t0: performance.now(), dur: 560 };
      hovered = true; // keep still during the tween
      setTimeout(() => {
        if (!certBox || !certBox.matches(":hover")) hovered = false;
      }, 620);
    }

    function loop(t) {
      if (!lastT) lastT = t;
      const dt = Math.min(64, t - lastT) / 1000;
      lastT = t;
      const lbOpen = document.body.classList.contains("lb-open");
      if (tween) {
        const p = Math.min(1, (t - tween.t0) / tween.dur);
        const e = 1 - Math.pow(1 - p, 3);
        offset = tween.from + (tween.to - tween.from) * e;
        if (p >= 1) {
          offset = ((offset % setWidth) + setWidth) % setWidth;
          tween = null;
        }
        paint();
      } else if (!hovered && !lbOpen && !document.hidden) {
        offset += SPEED * dt;
        if (offset >= setWidth) offset -= setWidth;
        paint();
        syncDots();
      }
      raf = requestAnimationFrame(loop);
    }

    /* pause on hover, resume on leave */
    certBox?.addEventListener("mouseenter", () => {
      hovered = true;
    });
    certBox?.addEventListener("mousemove", () => {
      hovered = true;
    });
    certBox?.addEventListener("mouseleave", () => {
      hovered = false;
      lastT = 0;
    });
    certBox?.addEventListener("focusin", () => {
      hovered = true;
    });
    certBox?.addEventListener("focusout", () => {
      hovered = false;
    });
    document.addEventListener("visibilitychange", () => {
      lastT = 0;
    });

    prev?.addEventListener("click", () => jumpTo(offset - stepPx));
    next?.addEventListener("click", () => jumpTo(offset + stepPx));
    window.addEventListener("resize", () => {
      measure();
      paint();
      renderDots();
    });

    /* Build slides from data/images.json -> certs (string or {src,thumb,title}) */
    const buildCert = (item) => {
      const isObj = item && typeof item === "object";
      const full = isObj ? item.src || item.thumb : item;
      const thumb = isObj ? item.thumb || item.src : item;
      const title = (isObj && item.title) || "Certificate";
      const el = document.createElement("div");
      el.className = "cert";
      el.setAttribute("data-full", full || "");
      el.setAttribute("data-title", title);
      el.setAttribute("role", "button");
      el.setAttribute("tabindex", "0");
      const img = document.createElement("img");
      img.src = thumb || "";
      img.alt = title;
      img.loading = "lazy";
      const zoom = document.createElement("span");
      zoom.className = "cert-zoom";
      zoom.setAttribute("aria-hidden", "true");
      el.append(img, zoom);
      return el;
    };

    /* one extra copy of the set makes the loop seamless */
    function buildSet(list) {
      certTrack.innerHTML = "";
      list.forEach((it) => certTrack.appendChild(buildCert(it)));
      baseCount = list.length;
      const originals = [...certTrack.children];
      if (baseCount > 1) {
        originals.forEach((n) => {
          const copy = n.cloneNode(true);
          copy.setAttribute("aria-hidden", "true");
          copy.removeAttribute("tabindex");
          copy.removeAttribute("role");
          certTrack.appendChild(copy);
        });
      }
      measure();
      offset = 0;
      paint();
      renderDots();
      if (!raf) raf = requestAnimationFrame(loop);
    }
    renderCerts = (list) => {
      if (!Array.isArray(list) || !list.length) return;
      buildSet(list);
    };

    /* first paint from the static HTML cards */
    baseCount = certTrack.children.length;
    const staticItems = [...certTrack.children].map((c) => ({
      src: c.getAttribute("data-full"),
      thumb: c.querySelector("img")?.getAttribute("src"),
      title: c.getAttribute("data-title")
    }));
    buildSet(staticItems);

    /* ---------- Lightbox (magnifier) ---------- */
    const lb = document.createElement("div");
    lb.className = "lightbox";
    lb.innerHTML =
      '<button class="lightbox__close" aria-label="Close">\u2715</button>' +
      '<button class="lightbox__nav prev" aria-label="Previous">\u2039</button>' +
      '<button class="lightbox__nav next" aria-label="Next">\u203a</button>' +
      '<img class="lightbox__img" alt="">' +
      '<div class="lightbox__cap"></div>';
    document.body.appendChild(lb);
    const lbImg = lb.querySelector(".lightbox__img");
    const lbCap = lb.querySelector(".lightbox__cap");
    let lbIndex = 0;

    function openLb(i) {
      const certs = [...certTrack.querySelectorAll(".cert")].slice(
        0,
        baseCount || undefined
      );
      if (!certs.length) return;
      lbIndex = (i + certs.length) % certs.length;
      const c = certs[lbIndex];
      lb.classList.add("loading");
      lbImg.onload = () => lb.classList.remove("loading");
      lbImg.onerror = () => lb.classList.remove("loading");
      lbImg.src = c.getAttribute("data-full") || c.querySelector("img").src;
      if (lbImg.complete) lb.classList.remove("loading");
      lbImg.alt = c.getAttribute("data-title") || "Certificate";
      lbCap.textContent = c.getAttribute("data-title") || "";
      lb.classList.add("open");
      document.body.classList.add("lb-open");
      document.body.style.overflow = "hidden";
    }
    function closeLb() {
      lb.classList.remove("open");
      document.body.classList.remove("lb-open");
      document.body.style.overflow = "";
    }
    certTrack.addEventListener("click", (e) => {
      const c = e.target.closest(".cert");
      if (!c) return;
      const all = [...certTrack.querySelectorAll(".cert")].indexOf(c);
      openLb(all % (baseCount || 1));
    });
    certTrack.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const c = e.target.closest(".cert");
      if (!c) return;
      e.preventDefault();
      const all = [...certTrack.querySelectorAll(".cert")].indexOf(c);
      openLb(all % (baseCount || 1));
    });
    lb.addEventListener("click", (e) => {
      if (e.target.closest(".lightbox__close")) return closeLb();
      if (e.target.closest(".lightbox__nav.prev")) return openLb(lbIndex - 1);
      if (e.target.closest(".lightbox__nav.next")) return openLb(lbIndex + 1);
      if (e.target === lb || e.target === lbImg) closeLb();
    });
    document.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") closeLb();
      else if (e.key === "ArrowLeft") openLb(lbIndex - 1);
      else if (e.key === "ArrowRight") openLb(lbIndex + 1);
    });

    renderDots();
  }

  /* ---------- Category strips: dynamic count, whole portrait photo, premium hover ---------- */
  const stripsRow = document.querySelector(".strips");
  const CAT_LABELS = {
    "cat-fire-alarm": "Fire Alarm Cables",
    "cat-network": "Network Patch Cables",
    "cat-security": "Security Alarm Cables",
    "cat-solar": "Solar Cables",
    "cat-power": "Power Cables",
    "cat-speaker": "Speaker Cables",
    "cat-telephone": "Telephone Cables"
  };
  const DEFAULT_CATS = [
    "assets/img/cat-fire-alarm.png",
    "assets/img/cat-network.png",
    "assets/img/cat-security.png",
    "assets/img/cat-solar.png"
  ];
  let currentCats = DEFAULT_CATS.slice();

  function buildStrips(urls) {
    if (!stripsRow) return;
    if (Array.isArray(urls) && urls.length) currentCats = urls.slice();
    const list = currentCats.filter(Boolean);
    if (!list.length) return;

    stripsRow.classList.remove("ready");
    stripsRow.style.setProperty("--cats", list.length);
    stripsRow.innerHTML = "";
    /* slots 2 and 3 pull two random mascot shots out of four on every load */
    const MASCOTS = [
      "assets/img/mascot-1.jpg",
      "assets/img/mascot-2.jpg",
      "assets/img/mascot-3.jpg",
      "assets/img/mascot-4.jpg"
    ];
    const mascotPick = MASCOTS.slice().sort(() => Math.random() - 0.5).slice(0, 2);
    let mascotUsed = 0;

    list.forEach((src, i) => {
      const useMascot = (i === 1 || i === 2) && mascotUsed < mascotPick.length;
      const a = document.createElement("a");
      a.className = useMascot ? "strip strip--mascot" : "strip";
      a.href = "#contact";
      const img = document.createElement("img");
      img.src = useMascot ? mascotPick[mascotUsed++] : src;
      img.loading = "eager";
      img.alt = CAT_LABELS[(src.split("/").pop() || "").replace(/\.(png|jpe?g|webp)$/i, "")] || "Product category";
      const lbl = document.createElement("span");
      lbl.className = "label";
      lbl.textContent = img.alt === "Product category" ? "View Products" : img.alt;
      a.append(img, lbl);
      stripsRow.appendChild(a);
    });
    requestAnimationFrame(() => stripsRow.classList.add("ready"));
  }
  buildStrips();

  /* ---------- Generic carousel (workshop) ---------- */
  document.querySelectorAll("[data-carousel]").forEach((scope) => {
    const track = scope.querySelector(".carousel-track");
    const prev = scope.querySelector(".carousel-prev");
    const next = scope.querySelector(".carousel-next");
    if (!track) return;
    let i = 0;
    const per = () => (window.innerWidth <= 900 ? 1 : 3);
    const move = (d) => {
      const max = track.children.length - per();
      i = Math.max(0, Math.min(i + d, max));
      track.style.transform = `translateX(-${i * (100 / per())}%)`;
    };
    prev?.addEventListener("click", () => move(-1));
    next?.addEventListener("click", () => move(1));
  });

  /* ---------- Tabs ---------- */
  document.querySelectorAll("[data-tabs]").forEach((wrap) => {
    const tabs = wrap.querySelectorAll(".tab");
    const panels = wrap.querySelectorAll(".tab-panel");
    tabs.forEach((t) =>
      t.addEventListener("click", () => {
        tabs.forEach((x) => x.classList.remove("active"));
        t.classList.add("active");
        const target = t.getAttribute("data-tab");
        panels.forEach((p) =>
          p.classList.toggle("is-active", p.getAttribute("data-panel") === target)
        );
      })
    );
  });

  /* ---------- FAQ accordion ---------- */
  document.querySelectorAll(".faq-item").forEach((item) => {
    const q = item.querySelector(".faq-q");
    q?.addEventListener("click", () => {
      const a = item.querySelector(".faq-a");
      const open = item.classList.contains("open");
      document.querySelectorAll(".faq-item.open").forEach((o) => {
        o.classList.remove("open");
        o.querySelector(".faq-a").style.maxHeight = null;
      });
      if (!open) {
        item.classList.add("open");
        a.style.maxHeight = a.scrollHeight + "px";
      }
    });
  });

  /* ---------- Product gallery ---------- */
  document.querySelectorAll("[data-gallery]").forEach((g) => {
    const main = g.querySelector("[data-main-img]");
    const thumbs = g.querySelectorAll(".th");
    thumbs.forEach((th) =>
      th.addEventListener("click", () => {
        thumbs.forEach((x) => x.classList.remove("active"));
        th.classList.add("active");
        main.src = th.querySelector("img").src;
      })
    );
  });

  /* ---------- Video modal (plays at original size) ---------- */
  const modal = document.querySelector("#videoModal");
  if (modal) {
    const video = modal.querySelector("video");
    const box = modal.querySelector(".modal__box");
    const close = modal.querySelector(".modal__close");

    /* size the player to the video's native resolution (never upscale) */
    function fitNative() {
      const vw = video.videoWidth;
      const vh = video.videoHeight;
      if (!vw || !vh) return;
      const scale = Math.min(
        1,
        (window.innerWidth - 48) / vw,
        (window.innerHeight - 48) / vh
      );
      box.style.width = Math.round(vw * scale) + "px";
      box.style.height = Math.round(vh * scale) + "px";
      video.style.width = "100%";
      video.style.height = "100%";
    }
    video.addEventListener("loadedmetadata", fitNative);
    window.addEventListener("resize", () => {
      if (modal.classList.contains("open")) fitNative();
    });

    document.querySelectorAll("[data-video]").forEach((btn) => {
      const inline = btn.classList.contains("about__media");
      if (inline) {
        let iv = btn.querySelector("video.about-video");
        if (!iv) {
          iv = document.createElement("video");
          iv.className = "about-video";
          iv.controls = true;
          iv.playsInline = true;
          iv.preload = "none";
          btn.appendChild(iv);
        }
        const stopInline = () => {
          iv.pause();
          btn.classList.remove("playing");
        };
        btn.addEventListener("click", (e) => {
          if (e.target.closest(".video-close")) { stopInline(); return; }
          if (btn.classList.contains("playing")) return;
          const src = btn.getAttribute("data-video");
          if (!src) return;
          iv.src = src;
          iv.poster = btn.getAttribute("data-poster") || "";
          btn.classList.add("playing");
          iv.play().catch(() => {});
        });
        iv.addEventListener("ended", stopInline);
        return;
      }
      btn.addEventListener("click", () => {
        const src = btn.getAttribute("data-video");
        const poster = btn.getAttribute("data-poster") || "";
        if (!src) {
          let tip = modal.querySelector(".modal__tip");
          if (!tip) {
            tip = document.createElement("div");
            tip.className = "modal__tip";
            tip.style.cssText =
              "padding:26px 30px;color:#0a1f44;font-size:14px;line-height:1.7;background:#fff;border-radius:10px;max-width:520px";
            box.appendChild(tip);
          }
          tip.hidden = false;
          tip.textContent =
            "\u5c1a\u672a\u4e0a\u4f20\u89c6\u9891\uff1a\u8bf7\u5728\u7ba1\u7406\u540e\u53f0 admin.html \u7684\u300cAbout us \u89c6\u9891\u300d\u4e0a\u4f20 mp4/webm/ogg\uff0c\u9996\u9875\u4f1a\u6309\u89c6\u9891\u539f\u59cb\u5c3a\u5bf8\u64ad\u653e\u3002";
          video.hidden = true;
          box.style.width = "";
          box.style.height = "";
          modal.classList.add("open");
          document.body.style.overflow = "hidden";
          return;
        }
        const tipEl = modal.querySelector(".modal__tip");
        if (tipEl) tipEl.hidden = true;
        video.hidden = false;
        video.querySelector("source").src = src;
        video.poster = poster;
        video.load();
        modal.classList.add("open");
        document.body.style.overflow = "hidden";
        video.play().catch(() => {});
      });
    });
    const shut = () => {
      modal.classList.remove("open");
      document.body.style.overflow = "";
      video.pause();
    };
    close?.addEventListener("click", shut);
    modal.addEventListener("click", (e) => {
      if (e.target === modal) shut();
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") shut();
    });
  }

  /* ---------- Editable media from admin backend (data/images.json) ---------- */
  const heroHexes = document.querySelectorAll(".hexgrid .hex img");
  const aboutMedia = document.querySelector(".about__media");
  fetch("data/images.json", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((cfg) => {
      if (!cfg) return;
      if (Array.isArray(cfg.hero) && heroHexes.length) {
        heroHexes.forEach((img, i) => {
          const src = cfg.hero[i % cfg.hero.length];
          if (src) img.src = src;
        });
      }
      if (Array.isArray(cfg.categories) && cfg.categories.length) {
        buildStrips(cfg.categories);
      }
      if (renderCerts && Array.isArray(cfg.certs) && cfg.certs.length) {
        renderCerts(cfg.certs);
      }
      if (cfg.aboutImage && aboutMedia) {
        aboutMedia.querySelector("img").src = cfg.aboutImage;
        aboutMedia.setAttribute("data-poster", cfg.aboutImage);
      }
      if (aboutMedia) {
        if (cfg.video) {
          aboutMedia.setAttribute("data-video", cfg.video);
          aboutMedia.classList.add("has-video");
        } else {
          aboutMedia.removeAttribute("data-video");
        }
      }
    })
    .catch(() => {});

  /* ---------- Reveal on scroll ---------- */
  const revealables = document.querySelectorAll(".reveal");
  const showNow = (el) => {
    el.classList.add("in");
    el.style.transition = "none";
    requestAnimationFrame(() => {
      el.style.transition = "";
    });
  };
  if (!("IntersectionObserver" in window) || !revealables.length) {
    revealables.forEach(showNow);
  } else {
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    /* Anything already on screen at load is shown immediately, so the
       first paint is never blank even if the observer callback is late. */
    revealables.forEach((r) => {
      const b = r.getBoundingClientRect();
      if (b.top < window.innerHeight && b.bottom > 0) showNow(r);
      else io.observe(r);
    });
  }
})();

