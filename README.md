# study-with-someone

A WebRTC study app for watching a study partner in real time.

## Running the code

1. Run `npm ci`.
2. If you don't have a local `.env`, copy `.env.example` to `.env` and adjust the backend URLs.
3. Run `npm run dev`.

## Deployment

Run `npm run build` to generate `build/`. The tracked `.env.production` contains public defaults for the existing service. No extra environment setup is required for that deployment.

To override these defaults, set `VITE_API_BASE_URL`, `VITE_WS_URL` or `VITE_MAX_VIEWERS` in the build environment and rebuild. Use HTTPS and WSS in production. Check the Content Security Policy in `index.html` when changing origins.

Never put secrets in `.env.production` or any `VITE_` variable. Browser bundles expose these values.

### Security headers

Vite uses the response headers in `vite.config.ts` for development and preview. The production build writes the same rules to `build/_headers`. Deploy the entire `build/` directory to Cloudflare Pages so that the rules apply to static responses. For a Pages Function or a host that ignores `_headers`, set these headers on the HTTP response directly.

The HTML policy in `index.html` controls resource loading. The HTTP policy adds `frame-ancestors 'none'` to prevent embedding. Keep both policies in place.

After deployment, run `curl -sSI https://www.study-with-someone.com/` and compare the response with `build/_headers`.

## Video privacy

The sunglasses effect processes one face at a time. It does not guarantee anonymity. When detection fails, the filtered video goes black. Turning off the effect restores the camera feed. A failed connection returns to the start screen.

Run `npm test` for the camera, signaling and filtering regression tests.
