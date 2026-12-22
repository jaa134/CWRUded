# Static site checks and releases

[README](../README.md) · [Workflow](../.github/workflows/ci.yml) · [Hosting](development.md#publish-a-static-build) · [Live site](https://cwruded.jacob-alspaw.com/)

## Local development

Use Node.js 24 from [`.nvmrc`](../.nvmrc). With nvm, run `nvm install` in the repository root.
The deployment tests need Bash and Git.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run check
```

### Run all or part of the checks

`npm run check` runs these three steps in order. It never publishes or contacts Hostinger.

| Command               | What it checks                                                 |
| --------------------- | -------------------------------------------------------------- |
| `npm run check:code`  | Lint, formatting, types and unit tests.                        |
| `npm run test:deploy` | Test the publisher and live checks locally.                    |
| `npm run check:site`  | Build once, verify the files and run Playwright on that build. |

Deployment tests use temporary Git repositories and simulated responses.
To focus on one code check, run `npm run lint`, `npm run format:check`, `npm run typecheck` or `npm test`.

- `npm run format` applies Prettier and ESLint layout fixes.
- `npm run lint:fix` applies all available ESLint fixes.
- `npm run test:unit` is an alias for `npm test`.

### Inspect the static build

| Command                  | Purpose                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------- |
| `npm run build`          | Generate `.output/public/` and write the source commit and build time to `release.json`. |
| `npm run verify:release` | Validate the generated files before publishing.                                          |
| `npm run preview`        | Serve the build at [127.0.0.1:4398](http://127.0.0.1:4398/).                             |
| `npm run test:e2e`       | Run Playwright against the existing build.                                               |

Rebuild after editing the app. `npm run generate` is an alias for `npm run build`.

## GitHub Actions

**Check and build** and **Deployment tests** run in parallel on pull requests and pushes to source branches.
Only a push to `main` publishes automatically. Pushes to `production` skip CI.

GitHub keeps Playwright reports for seven days. Pushes and manual builds on `main` also save the tested site for seven days.
Download them under **Artifacts** on the run page.

### Run a workflow manually

In **Actions → CI → Run workflow**, select `main` and choose an action.

| Action                  | Result                                                                |
| ----------------------- | --------------------------------------------------------------------- |
| `checks-only` (default) | Run both checks without publishing.                                   |
| `publish`               | Run both checks, publish the tested site and verify it live.          |
| `verify-only`           | Check the current `production` commit without building or publishing. |

### Publish to Hostinger

1. After both checks pass, **Publish static site** downloads the tested files and confirms the source commit is still current on `main`.
2. The publisher updates the root of `production` with the contents of `.output/public/`. It skips identical trees and records the resulting commit.
3. Hostinger’s Git integration pulls `production` into the website root. Keep automatic deployment enabled in hPanel. Hostinger needs no build command or Node process.

Only the publish job has write access. Restrict the GitHub `production` environment to `main`.

The GitHub Actions repository variable `HOSTINGER_URL` defaults to `https://cwruded.jacob-alspaw.com/`.
Use an HTTPS site root if the address changes.
Set `NUXT_PUBLIC_SITE_URL` separately for canonical links and social cards.

## Strict live verification

CI checks the published commit. Each attempt compares the live `release.json` and homepage with the files in Git.
It then checks the entry script, stylesheet, page payload, campus map, manifest, photo, thumbnail and social image.

1. **Verify live site** polls for up to two minutes. Each request has a 15-second limit and uses a unique URL to avoid cached responses.
2. After a failure, the verifier waits 5, 10, 20 and then 30 seconds between attempts. It rechecks the release and homepage before resuming unfinished files.
3. If the site is still unconfirmed, **Retry live verification** starts over on a fresh runner with six more minutes. **If verification still fails, the workflow fails.**

Runner setup and queue time are separate. A failed check leaves the published commit in place.

### Diagnose a failure

- Check the failing path, error, attempt number and elapsed time in the job log. For repeated timeouts, check site connectivity.
- Compare the logged `production` commit with **All deployments** in hPanel. Check the branch, automatic deployment, document root and caches.
- If an older release lacks `release.json`, publish a tested build with this workflow first.

After fixing the issue, run `verify-only` on `main` or use `npm run verify:live` locally.
The local command fetches `production` from `origin` and checks the live site for up to eight minutes in one run.
It leaves the working tree and remote branch unchanged.
