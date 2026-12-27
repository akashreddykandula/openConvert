# Contributing

1. Fork the repository and create a branch.
2. `npm ci`, then `npm run dev`.
3. Before a pull request: `npm run lint && npm run typecheck && npm test && npm run test:e2e`.

## Adding a tool

1. Write a `Converter` in `src/converters/`: `(files, { options, signal, onProgress }) => Promise<OutputFile[]>`.
2. Register it in `src/config/tools.ts`. The page, settings, queue and ZIP come for free.
3. Honour `signal`, throw `UserError` for messages people should see, and release workers and object URLs.
4. Add an end-to-end test in `tests/e2e/run.mjs` that checks the real output bytes.

Rules: no uploads, no analytics, no third-party network calls for user data, and never list a format that is not implemented and tested. New dependencies need a license compatible with the project.
