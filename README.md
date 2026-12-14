# PicShine AI

[Open the live studio](https://siddharth446.github.io/portfolio/picshine/)

## Run locally

Use Node 22 or 24. Run `npm ci`, `npm run typecheck`, `npm run build`, then `npm start`. By default Next redirects to the standalone on-device editor. For static hosting, serve all five files in `public/studio` together over HTTPS or localhost. No API key is needed. Use HTTP rather than opening the file directly because effects run in web workers.

## Tools

Open, paste, drop or capture an image. Each effect previews against the last committed state. Apply edits to stack them. Drag the comparison slider, use undo/redo, or reset to the imported image. Downloads export the entire preview. The five most recent exports are held in tab memory. Native file sharing requires browser support and otherwise falls back to download.

- Smart enhance uses an offline, 12-unit residual network plus tone and saturation correction. Reproduce its weights with `python scripts/train.py` using NumPy and scikit-learn. The training data consists of synthetic noisy edges, not faces.
- Colorize uses a tonal palette. Scratch repair targets narrow outliers. Face focus is a user-positioned region. Background cutout matches edge-connected colors and works best on plain backdrops. Use PNG to keep alpha. Inspect fine details before exporting.
- The 22 looks are local pixel effects. Adjust exposure, contrast, saturation and warmth, rotate or mirror. GIF import uses one frame. Input limit is 25 MB and the working image is limited to 4 MP and 4096 px per side. Resizing to 2× or 4× uses interpolation, capped at 16 MP and 8192 px per side.
- The optional sample portrait loads from images.unsplash.com. An offline landscape is available if the request fails. No upload is required for editing.

## Optional Next cloud mode

Set both GOOGLE_API_KEY and PICSHINE_IMAGE_MODEL in server-side environment variables only. Use an image-output model ID available to your Google project. Restart Next. The original cloud UI and filters send selected JPEG, PNG or WebP photos (up to 6 MiB) to the Google image generation API via server actions. Google access, quotas, billing, availability and actual model output are external dependencies. Do not expose a paid endpoint publicly until you add authentication, server-side usage limits and abuse controls. The existing browser usage counter is a UI aid only. The public Pages build has no cloud credentials, external ads, payments or server processing.

## QA

Run `python scripts/smoke.py` after installing Python Playwright, Pillow and Chromium, with the production app running on localhost:3000. Set BASE_URL or CHROMIUM_PATH to override. This uses a generated test fixture and a synthetic camera feed. It tests pixel changes, transparency, undo/redo, file export, history, camera capture and viewport widths. It does not measure perceptual quality or authorize paid cloud calls.

For offline cloud contract tests, run `node --import tsx scripts/cloud-test.ts`. This replaces fetch with a mock and validates request and response handling only.
