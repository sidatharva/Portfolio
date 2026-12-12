# Atharva Siddhanti — Interactive 3D Portfolio

An interactive 3D train journey through a sunlit sakura meadow and coastal bay, built with React, TypeScript, Three.js, React Three Fiber, and Tailwind CSS.

## Highlights

- **Cinematic Follow Camera**: Opens on a close-up of the train driver (`#intro`), then a single continuous camera rides alongside the train, orbiting smoothly from one station's framing to the next (`#about`, `#projects`, `#experience`, `#milestones`, `#contact`).
- **Living Sky**: Custom GLSL sky with layered distant mountains, drifting anime clouds, and a day-to-sunset journey that ends under the first evening stars, finished with bloom, vignette and ACES tone mapping.
- **Curated Projects & Previews**: Showcases ReLang, Friday, StudyHub, and UPI Payments Analytics with visual preview cards (`public/previews/`) and curated GitHub sync (only repos tagged with the `portfolio` topic or listed in the curated allowlist).
- **Accessible & Resilient Fallbacks**:
  - Lazy-loaded 3D scene (`React.lazy` + `Suspense`) with WebGL `ErrorBoundary` fallback to **2D Lite Mode**.
  - Respects `prefers-reduced-motion`, supports `Escape` & focus-trapping in modals, and syncs URL `#hashes` for shareable links and browser history.
  - One-click **Resume View** with print formatting and direct PDF download (`public/Atharva_Siddhanti_Resume.pdf`).
- **Visitor-Safe Edit Mode**: Authoring controls (`Upload Project`, `Sync`, `Spline Greybox`) are hidden in production builds and only appear when running locally (`npm run dev`).

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide Icons
- **3D & Shaders**: Three.js, `@react-three/fiber`, `@react-three/postprocessing`, custom GLSL sky/meadow/water shaders, `InstancedMesh`

## Local Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

## Updating Content & Media

- Edit portfolio bio, education, experience, and featured projects in `src/config/portfolio.ts`.
- Replace project preview SVGs in `public/previews/` with `.gif`, `.webp`, or `.png` captures (e.g., `relang.gif`, `friday.gif`).
- Replace `public/Atharva_Siddhanti_Resume.pdf` whenever you update your resume.
- Run `npm run dev` to use the local project uploader and export `src/config/custom-projects.json`.

## Deployment

Ready to deploy on **Vercel** (`npm run build` outputs to `dist/`).
