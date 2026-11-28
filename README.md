# Unitly

An unofficial QPI calculator and schedule planner for Ateneo de Davao University students.

> Unofficial student project. Not affiliated with Ateneo de Davao University.

Built with Vite, React, TypeScript and Tailwind CSS. It is a static site with no backend.

## Requirements

- Node.js 20 or newer

## Install

```bash
npm install
```

## Run

```bash
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## Build

```bash
npm run build     # type-checks, then outputs the static site to dist/
npm run preview   # serves dist/ locally
```

## Other scripts

| Command                | What it does               |
| ---------------------- | -------------------------- |
| `npm run lint`         | Run ESLint                 |
| `npm run format`       | Format files with Prettier |
| `npm run format:check` | Check formatting           |
| `npm test`             | Run tests once (Vitest)    |
| `npm run test:watch`   | Run tests in watch mode    |

## Project structure

```
src/
  components/   reusable UI pieces (Layout, Card)
  pages/        Landing, Calculator, HowItWorks
  lib/          pure logic (qpi.ts goes here)
  config/       grading.ts (grade points, rules)
  data/         curriculum data (mock for now)
  types/        TypeScript types
```

Theme colors and the font are defined in the `@theme` block in `src/index.css`
(Tailwind v4 keeps its config in CSS instead of `tailwind.config.js`).
