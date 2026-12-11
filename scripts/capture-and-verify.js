const { chromium } = require('playwright-core');
const path = require('path');
const fs = require('fs');

const baseUrl = process.env.STOCKSTART_URL || 'http://127.0.0.1:4173';
const outputDir = path.resolve(__dirname, '..', '..', 'tmp', 'stockstart');
const executablePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

async function expectVisible(locator, label) {
  await locator.waitFor({ state: 'visible', timeout: 10000 });
  console.log(`PASS: ${label}`);
}

async function main() {
  fs.mkdirSync(outputDir, { recursive: true });
  const browser = await chromium.launch({ executablePath, headless: true });

  try {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
    await desktop.goto(baseUrl, { waitUntil: 'networkidle' });
    await expectVisible(desktop.getByText('Build confidence before you invest.'), 'desktop home screen');
    await desktop.screenshot({ path: path.join(outputDir, 'stockstart-desktop-home.png'), fullPage: true });

    await desktop.getByText('Discover', { exact: true }).first().click();
    await expectVisible(desktop.getByText('Start with companies you recognise.'), 'discover screen');
    await desktop.screenshot({ path: path.join(outputDir, 'stockstart-desktop-discover.png'), fullPage: true });

    await desktop.getByRole('button', { name: /Open NVIDIA/ }).click();
    await expectVisible(desktop.getByText('In simple terms'), 'stock detail modal');
    await desktop.screenshot({ path: path.join(outputDir, 'stockstart-desktop-detail.png'), fullPage: true });

    await desktop.getByText('Practice buy', { exact: true }).click();
    await desktop.getByLabel('Number of practice shares').fill('1');
    await desktop.getByRole('button', { name: 'Confirm practice buy' }).click();
    await expectVisible(desktop.getByText(/Practice buy confirmed: 1 NVDA share/), 'practice buy confirmation');

    await desktop.getByText('Set alert', { exact: true }).click();
    await desktop.getByLabel('Alert target price').fill('130');
    await desktop.getByRole('button', { name: 'Save practice alert' }).click();
    await expectVisible(desktop.getByText(/Practice alert saved for NVDA/), 'price alert confirmation');
    await desktop.getByRole('button', { name: 'Close company details' }).click();

    await desktop.getByText('Portfolio', { exact: true }).first().click();
    await expectVisible(desktop.getByText(/4 shares at/), 'portfolio updated after practice buy');
    await desktop.screenshot({ path: path.join(outputDir, 'stockstart-desktop-portfolio.png'), fullPage: true });

    await desktop.getByText('Alerts', { exact: true }).first().click();
    await expectVisible(desktop.getByText('Notify when price is above $130.00'), 'saved NVDA price alert');
    await desktop.screenshot({ path: path.join(outputDir, 'stockstart-desktop-alerts.png'), fullPage: true });

    const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
    await mobile.goto(baseUrl, { waitUntil: 'networkidle' });
    await expectVisible(mobile.getByText('Build confidence before you invest.'), 'mobile home screen');
    await mobile.screenshot({ path: path.join(outputDir, 'stockstart-mobile-home.png'), fullPage: true });
    await mobile.getByText('Discover', { exact: true }).last().click();
    await mobile.getByRole('button', { name: /Open Apple/ }).click();
    await expectVisible(mobile.getByText('In simple terms'), 'mobile stock detail modal');
    await mobile.screenshot({ path: path.join(outputDir, 'stockstart-mobile-detail.png'), fullPage: false });

    console.log(`Screenshots: ${outputDir}`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
