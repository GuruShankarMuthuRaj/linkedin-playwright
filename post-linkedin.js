import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const email = process.env.LINKEDIN_EMAIL;
const password = process.env.LINKEDIN_PASSWORD;
const postText = process.env.LINKEDIN_POST_TEXT || 'As a QE enthusiast and leader, I built this automated LinkedIn post using Node.js, Playwright and AI-prompting guidance. I started with installation, setup, and prompt engineering, then automated login and publish in a single coding exercise.';
const debugDir = path.resolve('./post-linkedin-debug');

if (!email || !password) {
  console.error('Missing required environment variables. Set LINKEDIN_EMAIL and LINKEDIN_PASSWORD.');
  process.exit(1);
}

function ensureDebugDir() {
  if (!fs.existsSync(debugDir)) {
    fs.mkdirSync(debugDir, { recursive: true });
  }
}

async function saveScreenshot(page, name) {
  try {
    ensureDebugDir();
    await page.screenshot({ path: path.join(debugDir, `${name}.png`), fullPage: true });
    console.log(`Saved screenshot: ${name}.png`);
  } catch (e) {
    console.warn('Could not save screenshot:', e);
  }
}

async function run() {
  console.log('Starting LinkedIn automation...');
  const browser = await chromium.launch({ headless: false, args: ['--disable-dev-shm-usage', '--no-sandbox'] });
  browser.on('disconnected', () => console.log('Browser disconnected event.'));

  const context = await browser.newContext();
  context.on('close', () => console.log('Browser context closed.'));

  let page = await context.newPage();
  page.on('close', () => console.log('Page closed event.'));

  console.log('Navigating to LinkedIn login page...');
  await page.goto('https://www.linkedin.com/login', { waitUntil: 'domcontentloaded' });

  console.log('Filling login form...');
  await page.fill('input#username', email);
  await page.fill('input#password', password);

  console.log('Submitting login...');
  await Promise.all([
    page.click('button[type="submit"]'),
    page.waitForNavigation({ waitUntil: 'networkidle', timeout: 30000 }).catch(() => null),
  ]);

  console.log('Saving login page screenshot...');
  await saveScreenshot(page, 'after-login-submit');

  if (page.isClosed()) {
    console.log('Original page closed after login. Switching to the active page.');
    const pages = context.pages();
    if (pages.length === 0) {
      throw new Error('No active page found after login.');
    }
    page = pages[pages.length - 1];
    console.log('Switched to page URL:', page.url());
    page.on('close', () => console.log('New page closed event.'));
  }

  console.log('Waiting for homepage feed to load...');
  await page.waitForSelector(
    'button:has-text("Start a post"), button:has-text("Create a post"), button[aria-label="Start a post"], div[role="button"]:has-text("Start a post"), div[data-control-name="sharebox_trigger"], div[data-qa="sharebox-initial"], div[class*="share-box__trigger"]',
    { timeout: 60000 }
  );

  const currentUrl = page.url();
  console.log('Current URL after login:', currentUrl);
  if (currentUrl.includes('/checkpoint') || currentUrl.includes('/login-submit')) {
    throw new Error('LinkedIn login may require verification or extra steps. Check browser window.');
  }

  const acceptButton = page.locator('button:has-text("Accept")');
  if (await acceptButton.count() > 0) {
    console.log('Accepting cookies/consent dialog...');
    await acceptButton.first().click();
  }

  const startPostSelectors = [
    'button:has-text("Start a post")',
    'button:has-text("Create a post")',
    'button[aria-label="Start a post"]',
    'div[role="button"]:has-text("Start a post")',
    'div[data-control-name="sharebox_trigger"]',
    'div[data-qa="sharebox-initial"]',
    'div[class*="share-box__trigger"]',
    'span:has-text("Start a post")'
  ];

  let startPostButton = null;
  for (const selector of startPostSelectors) {
    const locator = page.locator(selector).first();
    const count = await locator.count();
    console.log(`Checking selector: ${selector} count=${count}`);
    if (count > 0 && await locator.isVisible()) {
      startPostButton = locator;
      break;
    }
  }

  if (!startPostButton) {
    await saveScreenshot(page, 'start-post-not-found');
    throw new Error('Could not find the Start a post button after login.');
  }

  console.log('Opening post composer...');
  await startPostButton.scrollIntoViewIfNeeded();
  await startPostButton.click({ timeout: 30000 });
  await page.waitForTimeout(2000);
  await saveScreenshot(page, 'after-opening-composer');
  console.log('Saved composer screenshot.');

  const editor = page.locator(
    '[role="textbox"][contenteditable="true"], div[role="textbox"], textarea'
  ).first();
  await editor.waitFor({ state: 'visible', timeout: 20000 });
  console.log('Typing post text...');
  await editor.click();
  await editor.evaluate((el, text) => {
    el.focus();
    el.innerText = text;
    el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
  }, postText);
  await page.waitForTimeout(2000);
  await editor.evaluate(el => el.blur());
  await page.keyboard.press('Tab');
  await page.waitForTimeout(1000);
  await saveScreenshot(page, 'after-filling-post');

  console.log('Waiting for LinkedIn to enable the Publish button...');
  await page.waitForTimeout(30000);

  const publishButtonSelectors = [
    'button:has-text("Post")',
    'button[aria-label="Post"]',
    'div[role="button"]:has-text("Post")'
  ];

  let publishButton = null;
  let publishSelector = null;
  for (const selector of publishButtonSelectors) {
    const locator = page.locator(selector).first();
    const count = await locator.count();
    console.log(`Checking publish selector: ${selector} count=${count}`);
    if (count > 0 && await locator.isVisible()) {
      publishButton = locator;
      publishSelector = selector;
      break;
    }
  }

  if (!publishButton) {
    await saveScreenshot(page, 'publish-button-not-found');
    throw new Error('Could not find the right-bottom Post button after composing the post.');
  }

  await publishButton.waitFor({ state: 'visible', timeout: 20000 });
  await page.waitForFunction(
    selector => {
      const btn = document.querySelector(selector);
      return btn && !btn.disabled && btn.offsetParent !== null;
    },
    publishSelector,
    { timeout: 120000 }
  );

  console.log('Publish button is visible and enabled. Clicking now...');
  await publishButton.scrollIntoViewIfNeeded();
  await publishButton.click({ timeout: 30000 });
  await saveScreenshot(page, 'after-clicking-publish');

  try {
    await page.waitForSelector(
      'text=Your post is being shared, text=Post published, text=Sharing now, text=Your post has been published',
      { timeout: 30000 }
    );
    console.log('Post publish confirmation detected.');
  } catch (e) {
    console.warn('Publish confirmation was not detected within 30 seconds.');
  }

  await saveScreenshot(page, 'after-publish-confirmation');
  console.log('Publish flow complete. Browser will remain open for review.');
  await new Promise(() => {});
}

run().catch(async (error) => {
  console.error('LinkedIn post failed:', error);
  process.exit(1);
});
