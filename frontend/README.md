# sms-tools web GUI

React + Vite frontend for the sms-tools analysis API.

- Dev: start the backend with `python -m uvicorn smstools.gui.api:app --port 8000`, then `pnpm install && pnpm dev`. The dev server proxies `/api` to port 8000.
- Build: `pnpm build` writes `dist/`.
- Check: `pnpm test`, `pnpm lint`, `pnpm exec tsc -p tsconfig.app.json --noEmit`.
