# Preflight demo

A production-oriented Next.js App Router prototype for checking scientific figure exports against common journal submission constraints. The browser-only analysis estimates effective DPI, format fit, print width, and dominant-color accessibility without sending unpublished figures to a server.

## Stack

- Next.js 16 App Router, React 19, and TypeScript
- shadcn/ui with Radix primitives and Tailwind CSS
- `react-dropzone` for accessible file selection and drag-and-drop
- Canvas and `createImageBitmap` for local image analysis
- Vitest for analysis-unit coverage

## Development

```sh
npm install
npm run dev
```

Then open `http://localhost:3000`.

## Verification

```sh
npm run check
```

This runs linting, TypeScript checks, unit tests, and a production build. GitHub Actions runs the same quality gates on pushes and pull requests.

## Deployment

The repository is connected to Vercel using the Next.js framework preset, the platform-default output directory, and `npm run build`.

## Important notes

- Uploaded figures remain in the browser and are never sent to an application server.
- TIFF decoding depends on the browser. PNG, JPEG, and WebP are the most reliable preview formats.
- Journal guidance changes; confirm requirements with the current author instructions.
- Color-vision simulation is illustrative rather than clinical.
- This is a concept prototype and is not an official BioRender product.
