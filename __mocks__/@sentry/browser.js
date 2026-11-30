// @sentry/browser ist ESM und wird in Jest nicht transformiert. Alle Tests, die
// SentryService (indirekt) laden, bekommen diesen No-op; SentryService.test.ts
// überschreibt ihn mit eigenem Mock.
module.exports = {
  init: () => {},
  close: () => Promise.resolve(true),
  captureException: () => {},
};
