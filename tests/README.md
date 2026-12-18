# Browser smoke tests

These tests use a local static server. No production accounts, registrations,
messages or photos should be created. Existing authenticated scenarios use
synthetic users and mocked Supabase endpoints.

## Run locally

Use Node.js 22 or newer:

```sh
npm ci
npx playwright install --with-deps chromium webkit
npm test
npx playwright test --project=webkit
npx playwright test --project=mobile-safari
```

Chromium and desktop WebKit run the complete suite. The mobile WebKit project
uses Playwright's iPhone 13 device descriptor (mobile viewport, touch, user
agent) and runs the explicitly tagged mobile and athlete regression tests.
This is a WebKit emulation on the test host, **not a physical iPhone or the iOS
Safari application**. GitHub Actions installs both browser engines.

The local server serves the same files at both `/` (custom-domain layout)
and `/raaz-borg/` (GitHub Pages project layout). The new smoke tests cover
both paths, slow fonts, missing shared JavaScript/observer APIs, mobile
navigation, language and unauthenticated roster entry. Other tests mock
webfonts to isolate the application.

If a local Chromium executable is installed, set
`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH` to its absolute path.
Use `RAAZ_TEST_PORT` to choose a different local test server port.
Do not point this test suite at production: several tests exercise simulated
mutation flows and should always be intercepted locally.

## Physical iPhone acceptance (before production release)

1. On an actual iPhone, open https://raazborg.com/ and
   https://jayjayanton.github.io/raaz-borg/ directly in Safari.
2. Repeat over Wi-Fi and cellular, in a private tab and a normal tab. Record
   iOS version, model, network, exact URL and any Safari error. Try the www
   variant and verify it follows the HTTPS redirect.
3. Verify the homepage heading, menu, realm deck, language toggle and
   persistence across navigation, and trailer controls.
4. Navigate to Competir, verify the belt and interest are preserved, and
   confirm the unauthenticated account view appears. Use an authorized QA
   account on a test deployment to check sign-in, sign-out, registration,
   returning-member routing, profile and language; do not submit a real
   duplicate roster registration. Confirm email verification/reset links
   return to the intended HTTPS host.
5. If an issue persists, capture the error or a Safari Web Inspector
   console/network trace (a Mac paired with the iPhone supports this).
