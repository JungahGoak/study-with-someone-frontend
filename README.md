# study-with-someone

A WebRTC study app for watching a study partner in real time.

## Running the code

1. Run `npm install`.
2. If you don't have a local `.env`, copy `.env.example` to `.env` and adjust the backend URLs.
3. Run `npm run dev`.

## Deployment

Run `npm run build` to generate `build/`. The tracked `.env.production` contains public defaults for the existing service. No extra environment setup is required for that deployment.

To override these defaults, set `VITE_API_BASE_URL`, `VITE_WS_URL` or `VITE_MAX_VIEWERS` in the build environment and rebuild. Use HTTPS and WSS in production. Check the Content Security Policy in `index.html` when changing origins.

Never put secrets in `.env.production` or any `VITE_` variable. Browser bundles expose these values.
