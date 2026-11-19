import { chromium } from 'playwright';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SCREENSHOT_DIR = path.join(__dirname, '../docs/screenshots');

async function testFixes() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();

  // 1. Login
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(1000);
  await page.click('#login-submit-btn');
  await page.waitForTimeout(2000);

  // 2. Collapse Sidebar and capture screenshot
  console.log('Testing collapsed sidebar...');
  const collapseBtn = page.locator('#sidebar-collapse-btn');
  if (await collapseBtn.isVisible()) {
    await collapseBtn.click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'bugfix_01_collapsed_sidebar.png') });
    console.log('Saved bugfix_01_collapsed_sidebar.png');
    // Expand back
    await page.click('#sidebar-expand-btn');
    await page.waitForTimeout(800);
  }

  // 3. Test Notification Center Popover
  console.log('Testing Notification Center popover...');
  const notifBtn = page.locator('button[title*="Pusat Notifikasi"]');
  if (await notifBtn.isVisible()) {
    await notifBtn.click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'bugfix_02_notification_popover.png') });
    console.log('Saved bugfix_02_notification_popover.png');
    // Close popover
    await page.keyboard.press('Escape');
    await page.waitForTimeout(500);
  }

  // 4. Test Subjects View with Table Sticky Header
  console.log('Testing Subjects View Table...');
  const subjectsTab = page.locator('#nav-tab-subjects');
  if (await subjectsTab.isVisible()) {
    await subjectsTab.click();
    await page.waitForTimeout(1500);
    
    // Scroll down the table
    await page.evaluate(() => {
      const scrollable = document.querySelector('.overflow-y-auto');
      if (scrollable) scrollable.scrollTop = 400;
    });
    await page.waitForTimeout(500);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'bugfix_03_subjects_table.png') });
    console.log('Saved bugfix_03_subjects_table.png');
  }

  await browser.close();
  console.log('Bugfix verification finished!');
}

testFixes().catch(e => {
  console.error('Error:', e);
  process.exit(1);
});
