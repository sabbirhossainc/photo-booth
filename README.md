# Photo Booth

A full-stack photo-sharing app: post photos, like and comment, get notifications, and manage your profile.

- **Web:** React 19, React Router 7, Vite 6, Tailwind 4 (`apps/web`)
- **API:** Node.js, Express 4, JWT auth (`apps/api`)

## Repository layout

```
photo-booth/
|-- package.json        npm workspaces + root scripts
|-- apps/
|   |-- web/            React SPA (Vite)
|   +-- api/            Express REST API
|-- openspec/           specs and planned changes
+-- exploration.md      codebase findings
```

## Requirements

- Node.js 20 or newer (LTS)
- npm 10 or newer

## Local development

```bash
# from the repo root, once
npm install

# configure the web app (points it at the local API)
echo "VITE_SERVER_BASE_URL=http://localhost:3000/api" > apps/web/.env.local

# run the API (port 3000) and web app (port 5173) together
npm run dev
```

Open http://localhost:5173.

### Root scripts

| Command | What it does |
|---|---|
| `npm run dev` | Starts the API and the web app together |
| `npm run dev:api` | Starts only the API (with auto-reload) |
| `npm run dev:web` | Starts only the web app |
| `npm run build` | Builds the web app into `apps/web/dist` |
| `npm run lint` | Lints both apps |
| `npm run seed` | Seeds demo data into the configured database |

Run any app-specific script with `npm run <script> -w apps/web` or `-w apps/api`.

## API

See [`apps/api/README.md`](apps/api/README.md) for the endpoints and configuration.
