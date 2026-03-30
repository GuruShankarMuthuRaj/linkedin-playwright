import { chromium } from 'playwright';

const executablePath = process.env.CHROME_EXECUTABLE || undefined;

async function openLinkedIn() {
  const browser = await chromium.launch({
    headless: false,
    executablePath,
  });

  const page = await browser.newPage();
  await page.goto('https://www.linkedin.com');
  await page.waitForTimeout(10000);
  await browser.close();
}

openLinkedIn().catch((error) => {
  console.error('Failed to launch LinkedIn:', error);
  process.exit(1);
});
