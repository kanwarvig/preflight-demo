# Preflight demo

A static, browser-only prototype for checking scientific figure exports against common journal submission constraints. It previews effective DPI, file-format fit, print width, and approximate red-green color-vision separation.

## Run locally

Open `index.html` directly, or serve the directory with any static server:

```sh
npx serve .
```

## Validate

```sh
npm install
npm run check
```

The same validation runs in GitHub Actions on pushes and pull requests.

## Deploy

The project is intentionally build-free. Import the repository into Vercel and use the default static settings; `index.html` is served from the repository root.

## Notes

- Uploaded figures are processed locally in the browser and are not sent to a server.
- Journal guidance changes. Confirm requirements against the target journal before submission.
- The color-vision simulation is illustrative rather than clinical.
- This is a concept prototype and is not an official BioRender product.
