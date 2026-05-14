# chem-logistics-flow

Web app for chemical logistics: fleet, routes, compliance, CRM, and related workflows.

## Prerequisites

- [Node.js](https://nodejs.org/) (using [nvm](https://github.com/nvm-sh/nvm) is recommended)

## Local development

```sh
npm install
npm run dev
```

The dev server listens on port 8080 by default (see `vite.config.ts`).

## Scripts

| Command        | Description              |
| -------------- | ------------------------ |
| `npm run dev`  | Start Vite dev server    |
| `npm run build` | Production build        |
| `npm run preview` | Preview production build |
| `npm run lint` | Run ESLint               |

## Stack

- Vite, TypeScript, React
- Tailwind CSS, shadcn-ui
- Supabase (see `supabase/` for migrations and edge functions)
