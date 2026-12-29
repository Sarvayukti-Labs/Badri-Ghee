<div align="center">
  <img src="assets/og-badri-cow-ghee.jpg" alt="The Himalayan Project — A2 Pure Badri Cow Ghee" width="100%" />

  <h1>The Himalayan Project — Badri Cow Ghee</h1>
  <p><strong>बद्री गाय का शुद्ध बिलोना घी</strong> · Hand-churned A2 Badri Cow Ghee from Uttarakhand</p>

  <p>
    <a href="https://lebhilo.com/products/the-himalayan-project-badri-cow-a2-ghee-1-litre"><strong>Buy 1 Litre Jar ↗</strong></a>
  </p>
</div>

---

## Highlights

- **Cinematic 192-Frame Scroll Reveal** — Full-viewport `devicePixelRatio`-aware HTML5 Canvas sequence (watermark-free, eased `requestAnimationFrame` scrubbing, prioritized preloader, chapter rail, Auto Play / Pause, and `prefers-reduced-motion` support).
- **Complete Brand Showcase** — Seamless transition from the scroll reveal into the heritage brand story, interactive 4-image product gallery, 4-stage traditional bilona journey, Himalayan landscape banner, kitchen pairings, recipes modal, FAQ accordion, and newsletter footer.
- **Optimized Media** — All 12 heritage photographs converted to `1600×900` WebP (`3.1 MB` total) and animation frames optimized to `39 MB`.
- **SEO & Social Ready** — Full Open Graph & Twitter/X `summary_large_image` cards (`1200×630`), JSON-LD `@graph` (`Organization`, `WebSite`, `Product`, `FAQPage`), multi-resolution favicon set, `site.webmanifest`, `sitemap.xml` (with Google Image entries), and `robots.txt`.

## Local Preview

```bash
python3 -m http.server 8080 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8080/`.

## Repository Structure

```text
├── index.html                  # Unified scroll reveal + brand showcase
├── styles.css                  # Scoped reveal styles & transition bridge
├── app.js                      # Canvas scrub engine & UI interactions
├── frames/                     # 192 cleaned 1080p scroll reveal frames
├── assets/
│   ├── photos/                 # Optimized WebP photos & SocialPreviewImage.png
│   ├── og-badri-cow-ghee.jpg   # 1200×630 Open Graph social preview (174 KB)
│   ├── stitch-logo-0.png       # Brand emblem (1024×1024)
│   ├── favicon-*.png           # 16, 32, 192, 512px icons
│   └── apple-touch-icon.png    # 180×180 iOS touch icon
├── favicon.ico                 # Multi-size ICO (16, 32, 48px)
├── site.webmanifest            # Web app manifest
├── sitemap.xml                 # XML sitemap + 13 image entries
└── robots.txt                  # Crawler rules & sitemap reference
```
