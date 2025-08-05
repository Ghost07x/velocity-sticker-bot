require('dotenv').config();
const { chromium } = require('playwright');
const fs = require('fs');

const VIN = process.env.VIN;
const USER = process.env.VELOCITY_USER;
const PASS = process.env.VELOCITY_PASS;

(async () => {
  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  try {
    console.log("🔧 Launching browser...");

    await page.goto('https://app.velocityautomotive.com/windowsticker', { waitUntil: 'networkidle' });
    await page.waitForTimeout(2000);

    await page.fill('input[type="email"], input[type="text"]', USER);
    await page.fill('input[type="password"]', PASS);
    await page.click('button:has-text("Log In"), button:has-text("Sign In")');
    await page.waitForTimeout(5000);

    const vinField = await page.$('input[placeholder*="VIN"], input[id*="vin"], input[name*="vin"]');
    if (!vinField) throw new Error('❌ VIN input field not found');
    await vinField.fill(VIN);
    console.log(`🔍 VIN entered: ${VIN}`);

    const submitBtn = await page.$('button:has-text("Submit")');
    if (!submitBtn) throw new Error('❌ Submit button not found');

    // Step 1: Try to open new tab
    let stickerPage;
    try {
      const [popup] = await Promise.all([
        context.waitForEvent('page', { timeout: 5000 }),
        submitBtn.click({ force: true }),
      ]);
      await popup.waitForLoadState('load');
      stickerPage = popup;
      console.log('🪟 New sticker tab opened and loaded.');
    } catch {
      console.log('↪️ No new tab opened — assuming sticker loaded in current page.');
      await submitBtn.click({ force: true });
      await page.waitForTimeout(5000);
      stickerPage = page;
    }

    await stickerPage.setViewportSize({ width: 1600, height: 2000 });
    await stickerPage.waitForTimeout(1000);

    const outputDir = './stickers';
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir);
    const filename = `${outputDir}/window_sticker_${VIN}.png`;

    await stickerPage.screenshot({ path: filename, fullPage: true });
    console.log(`✅ Sticker captured and saved to: ${filename}`);

  } catch (err) {
    console.error('❌ Error:', err.message || err);
  } finally {
    await browser.close();
  }
})();
