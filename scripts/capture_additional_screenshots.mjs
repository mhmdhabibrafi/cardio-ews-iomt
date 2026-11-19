import { chromium } from 'playwright';
import * as path from 'path';
import * as fs from 'fs';

const DASHBOARD_URL = 'http://localhost:3000';
const SCREENSHOT_DIR = path.resolve('docs/screenshots');

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function captureMore() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });

  const page = await context.newPage();

  try {
    // 1. Login
    await page.goto(DASHBOARD_URL, { waitUntil: 'networkidle' });
    await page.click('#btn-quick-admin');
    await page.click('#login-submit-btn');
    await sleep(1500);

    // 2. Capture Overview View (Dark Mode)
    await page.click('nav button:has-text("Dashboard")');
    await sleep(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '09_overview_command_center.png'), fullPage: true });

    // 3. Switch to Light Mode via Settings or Theme toggle
    await page.click('nav button:has-text("Settings & Audit")');
    await sleep(800);
    // Find light theme button in ThemeToggle (the button with 'light_mode' icon or 'Light' text)
    const lightBtn = await page.locator('button[title="Mode Light"]');
    if (await lightBtn.isVisible()) {
      await lightBtn.click();
      await sleep(1000);
    }
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '10_light_mode_settings.png'), fullPage: true });

    // 4. Capture Live Monitoring in Light Mode
    await page.click('nav button:has-text("Live Monitoring")');
    await sleep(1200);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '11_light_mode_live_monitoring.png'), fullPage: true });

    // 5. Capture AI Explanation (Light Mode)
    await page.click('nav button:has-text("AI Explanation")');
    await sleep(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '12_ai_explanation_clinical_insight.png'), fullPage: true });

    // 6. Capture Analytics (Light Mode)
    await page.click('nav button:has-text("Analytics")');
    await sleep(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '13_analytics_research_metrics.png'), fullPage: true });

    // 7. Capture System Health (Light Mode)
    await page.click('nav button:has-text("System Health")');
    await sleep(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '14_system_health_infrastructure.png'), fullPage: true });

    console.log('Successfully captured additional high-resolution theme screenshots!');
  } catch (err) {
    console.error('Error capturing additional screenshots:', err);
  } finally {
    await browser.close();
  }
}

captureMore().catch(console.error);
