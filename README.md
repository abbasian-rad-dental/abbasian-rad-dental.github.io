# مطب دندانپزشکی دکتر امیرحسین عباسیان راد

وب‌سایت رسمی مطب دندانپزشکی دکتر امیرحسین عباسیان راد — سعادت آباد، تهران.

**Live site:** https://abbasian-rad-dental.github.io/

## Local development

```bash
npm install
npm run dev
```

The site is served at `http://localhost:3000`.

## Build

```bash
npm run build
```

The static output is written to `dist/`.

## Deployment

Every push to `main` automatically builds the site and deploys it to GitHub Pages
via [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml).

Pages is configured to use **GitHub Actions** as its source, so no build output is
committed to the repository.

## Structure

- `index.html`, `about.html`, `services.html`, `features.html`, `gallery.html`, `insurances.html` — site pages (Vite multi-page build)
- `src/scripts/site.ts` — shared interactions
- `src/styles/main.css` — Tailwind styles
- `public/` — static assets, logos, sitemap, robots.txt
