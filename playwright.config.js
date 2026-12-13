// Testes do modo sem conta (localStorage). O Firebase fica desligado: tests/app.spec.js troca o firebase-config.js por null.
module.exports = {
  testDir: 'tests',
  snapshotPathTemplate: '{testDir}/telas/{arg}{ext}',
  use: { baseURL: 'http://localhost:5173', viewport: { width: 375, height: 812 }, locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' },
  expect: { toHaveScreenshot: { maxDiffPixels: 50 } },
  webServer: { command: 'python -m http.server 5173 --directory web', url: 'http://localhost:5173', reuseExistingServer: true },
};
