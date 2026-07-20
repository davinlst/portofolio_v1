# Repository Guidelines

> Whatever action that you can do, please do yourself. This includes starting apps and verification.

## Project Structure & Module Organization

This repository will contain a Next.js portfolio and waitlist landing page. Use the App Router and keep route files under `src/app/`. Place reusable UI in `src/components/`, section-level components in `src/components/sections/`, utilities and analytics helpers in `src/lib/`, and shared TypeScript types in `src/types/`. Store static images, icons, the resume, and other downloadable assets in `public/`.

Keep portfolio content separate from presentation where practical, for example in `src/data/projects.ts`, `experience.ts`, and `education.ts`. Put tests beside the code they cover or under `src/__tests__/`; use one approach consistently.

## Build, Test, and Development Commands

The project has not been scaffolded yet. Once `package.json` is present, expose these standard scripts:

- `npm install` - install pinned dependencies.
- `npm run dev` - start the local Next.js development server.
- `npm run build` - create a production build and catch integration errors.
- `npm run start` - serve the production build locally.
- `npm run lint` - run ESLint checks.
- `npm test` - run the automated test suite.

Document any additional analytics or end-to-end commands in `README.md`.

## Coding Style & Naming Conventions

Use TypeScript, two-space indentation, and functional React components. Name components in PascalCase (`ProjectCard.tsx`), hooks with a `use` prefix (`useScrollDepth.ts`), and utilities in camelCase. Prefer small, composable components and semantic HTML. Keep client components narrowly scoped; add `"use client"` only when browser APIs or interaction require it.

Run the configured formatter and `npm run lint` before committing. Never hard-code Google Tag Manager IDs or environment-specific endpoints; read them from `.env.local` through documented `NEXT_PUBLIC_*` variables.

## Testing Guidelines

Add unit tests for data transformations, analytics event builders, and interactive components. Name tests `*.test.ts` or `*.test.tsx`. Mock GTM/network calls and assert event payloads rather than sending real analytics traffic. Cover critical journeys - waitlist submission, resume download, project navigation, and scroll-depth tracking - with end-to-end tests when a framework is added.

## Commit & Pull Request Guidelines

No Git history exists yet. Use concise Conventional Commits such as `feat: add analytics dashboard` or `fix: prevent duplicate waitlist events`. Pull requests should explain the user-facing change, list verification performed, link relevant issues, and include screenshots or recordings for visual changes. Call out new environment variables, tracking events, or accessibility tradeoffs explicitly.
