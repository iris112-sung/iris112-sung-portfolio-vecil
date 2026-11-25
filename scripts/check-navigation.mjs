import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';

const url = process.env.TEST_URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'chrome' });

async function openMenu(page) {
  const menu = page.locator('.folio-menu-button');
  if (await menu.isVisible() && await menu.getAttribute('aria-expanded') === 'false') await menu.click();
}

async function sectionPosition(page, id) {
  return page.locator(id).evaluate(element => {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
    return Math.min(scrollY + element.getBoundingClientRect().top - padding, document.documentElement.scrollHeight - innerHeight);
  });
}

async function atSection(page, id) {
  await expect.poll(async () => Math.abs(await sectionPosition(page, id) - await page.evaluate(() => scrollY))).toBeLessThan(3);
}

async function activeSection(page, href) {
  await expect(page.locator('.folio-nav [aria-current]')).toHaveAttribute('href', href);
}

async function checkHeading(page, id) {
  await expect(page.locator(id)).toHaveCSS('transform', 'none');
  const bounds = await page.locator(id).boundingBox();
  const mask = await page.locator(id).locator('..').boundingBox();
  assert(bounds.y >= mask.y - 1 && bounds.y + bounds.height <= mask.y + mask.height + 1, `${id} is clipped by its reveal mask`);
}

try {
  for (const [width, height] of [[1440, 900], [768, 1024], [390, 844], [320, 700]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await expect(page.locator('.folio-loader')).toBeVisible();
    await expect(page.locator('.folio-loader')).toHaveCount(0);
    await expect(page.locator('.editorial-site')).not.toHaveAttribute('inert', '');
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(() => page.locator('.folio-hero-image img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    assert(await page.locator('.folio-masthead .folio-mask').evaluateAll(elements =>
      elements.every(element => element.scrollWidth <= element.clientWidth + 1 && element.getBoundingClientRect().right <= innerWidth)),
    'Oversized title clips or overflows');

    await page.evaluate(() => {
      window.scrollSamples = [];
      const sample = () => {
        window.scrollSamples.push(scrollY);
        window.sampleFrame = requestAnimationFrame(sample);
      };
      sample();
    });
    await page.locator('.folio-hero-action').click();
    await atSection(page, '#projects');
    const samples = await page.evaluate(() => {
      cancelAnimationFrame(window.sampleFrame);
      return window.scrollSamples;
    });
    const positions = new Set(samples.filter(y => y > 2 && y < samples.at(-1) - 2));
    assert(positions.size >= 3, 'Project CTA should scroll through intermediate positions');
    await activeSection(page, '#projects');
    await checkHeading(page, '#work-title');

    const entries = page.locator('.folio-project');
    await expect(entries).toHaveCount(3);
    if (width > 700) {
      await entries.nth(1).hover();
      await expect(page.locator('.folio-preview-image img[data-preview=true]')).toHaveAttribute('src', /reply\.png$/);
      await expect(page.locator('.folio-preview-image img[data-preview=true]')).toHaveCSS('opacity', '1');
      await entries.nth(2).focus();
      await expect(page.locator('.folio-preview-image img[data-preview=true]')).toHaveAttribute('src', /speaki\.png$/);
    } else {
      await expect(entries.first().locator('img')).toBeVisible();
      await expect.poll(() => entries.first().locator('img').evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    }
    const popupPromise = page.waitForEvent('popup');
    await entries.nth(1).click();
    const detail = await popupPromise;
    await expect(detail.locator('.case-hero h1')).toHaveText('Reply.');
    await detail.close();

    const before = await page.evaluate(() => ({ hash: location.hash, length: history.length }));
    for (const [section, href, heading] of [['#about', '#about', '#about-title'], ['#reading', '#/reviews', '#reading-title'], ['#contact', '#contact', '#contact-title'], ['#projects', '#projects', '#work-title']]) {
      await page.evaluate(top => window.scrollTo({ top, behavior: 'instant' }), await sectionPosition(page, section));
      await activeSection(page, href);
      await checkHeading(page, heading);
    }
    assert.deepEqual(await page.evaluate(() => ({ hash: location.hash, length: history.length })), before);

    await openMenu(page);
    await page.locator('.folio-nav [href="#about"]').click();
    await atSection(page, '#about');
    await activeSection(page, '#about');
    await page.goBack();
    await expect(page).toHaveURL(/#projects$/);
    await page.goForward();
    await expect(page).toHaveURL(/#about$/);
    await atSection(page, '#about');

    await openMenu(page);
    await page.locator('.folio-nav [href="#/reviews"]').click();
    await expect(page.locator('.folio-archive h1')).toHaveText('Reading notes.');
    await page.getByRole('textbox').fill('Flashattention');
    await expect(page.locator('.folio-archive .review-row')).toHaveCount(3);
    await page.locator('.folio-archive .review-row').first().click();
    await expect(page.locator('.folio-archive article')).not.toBeEmpty();
    await page.getByRole('button', { name: 'EN', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.goto(url);
    await expect(page.locator('.folio-loader')).toHaveCount(0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow');
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}: opening, type, image reveal, project links, smooth scrolling, section tracking, archive, and languages`);
    await page.close();
  }

  const reduced = await browser.newPage({ reducedMotion: 'reduce' });
  await reduced.goto(url);
  await expect(reduced.locator('.folio-loader')).toHaveCount(0);
  await expect(reduced.locator('.folio-hero-word').first()).toHaveCSS('animation-name', 'none');
  await expect(reduced.locator('html')).toHaveCSS('scroll-behavior', 'auto');
  await reduced.goto(`${url}#projects`);
  await atSection(reduced, '#projects');
  await expect(reduced.locator('.folio-loader')).toHaveCount(0);
  console.log('PASS: reduced-motion preference and direct section links');
} finally {
  await browser.close();
}
