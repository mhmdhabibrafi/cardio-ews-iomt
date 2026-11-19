import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCREENSHOT_DIR = path.join(__dirname, '../docs/screenshots');

async function capture() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  // 1. Login View
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01_login_view.png') });
  console.log('Saved 01_login_view.png');

  // Submit Login
  await page.click('#login-submit-btn');
  await page.waitForTimeout(2500);

  // 2. Live Monitor View (Default Light Mode)
  await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_live_monitor_light.png') });
  console.log('Saved 02_live_monitor_light.png');

  // 3. Live Monitor View with Paused ECG
  const pauseBtn = page.locator('button[title*="Jeda Tampilan"]');
  if (await pauseBtn.isVisible()) {
    await pauseBtn.click();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03_ecg_monitor_paused.png') });
    console.log('Saved 03_ecg_monitor_paused.png');
    // Resume
    await page.click('button[title*="Lanjutkan Tampilan"]');
  }

  // 4. Toggle Dark Mode
  const themeToggle = page.locator('#theme-toggle-btn');
  if (await themeToggle.isVisible()) {
    await themeToggle.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02_live_monitor_dark.png') });
    console.log('Saved 02_live_monitor_dark.png');
  }

  // Helper to switch tab and screenshot
  const tabs = [
    { id: 'overview', file: '04_overview_dashboard.png' },
    { id: 'simulation-control', file: '05_simulation_controls.png' },
    { id: 'alerts', file: '06_alert_management.png' },
    { id: 'ai-explanation', file: '07_ai_explanation.png' },
    { id: 'experiment-lab', file: '08_experiment_lab.png' },
    { id: 'analytics', file: '09_analytics_view.png' },
    { id: 'system-health', file: '10_system_health.png' },
    { id: 'settings', file: '11_settings_view.png' },
  ];

  for (const tab of tabs) {
    const tabSelector = `#nav-tab-${tab.id}`;
    if (await page.locator(tabSelector).isVisible()) {
      await page.click(tabSelector);
      await page.waitForTimeout(1000);
      await page.screenshot({ path: path.join(SCREENSHOT_DIR, tab.file) });
      console.log(`Saved ${tab.file}`);
    }
  }

  await browser.close();
  console.log('All screenshots captured successfully!');
}

capture().catch(err => {
  console.error('Capture error:', err);
  process.exit(1);
});
