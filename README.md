# Atharva Siddhanti — Interactive 3D Portfolio

An interactive 3D train journey through a sunlit sakura meadow and coastal bay, built with React, TypeScript, Three.js, React Three Fiber, and Tailwind CSS.

## Highlights

- **Boarding Opening**: The journey opens on the driver waiting on a wooden pier beside the intro card. He waves, and when you start the tour he walks over, climbs into the cab and takes his seat before the train departs.
- **Cinematic Follow Camera**: One continuous camera rides alongside the train, orbiting smoothly from one station's framing to the next (`#about`, `#projects`, `#experience`, `#milestones`, `#contact`). Motion uses a critically damped spring and eased multi-leg rides, so the train always pulls away and brakes without jolts.
- **Station-by-Station Navigation**: One scroll flick, swipe, arrow key, Space or button press rides the train to the next station; quick repeated presses chain onward from the destination, Back/Forward ride between visited stations, Home/End jump to the ends, and stray scrolling settles onto the nearest stop. Scrollable cards keep scrolling their own content.
- **Living Sky & Sea**: Custom GLSL sky with layered distant mountains, drifting anime clouds, and a day-to-sunset journey that ends under the first evening stars; low-poly islands with a lighthouse and a flock of gulls gliding alongside the train. Finished with bloom, vignette and ACES tone mapping, with automatic resolution scaling on slower devices.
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
