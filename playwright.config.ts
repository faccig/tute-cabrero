import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  // La dirección contra la que corren las pruebas.
  use: { baseURL: 'http://localhost:4173' },
  // Cada prueba corre dos veces: en un celular simulado y en una computadora.
  projects: [
    { name: 'celular', use: { ...devices['Pixel 7'] } },
    { name: 'escritorio', use: { ...devices['Desktop Chrome'] } },
  ],
  // Antes de probar, compila la aplicación y la levanta en local.
  webServer: {
    command: 'npm run build && npm run preview -- --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
  },
});
