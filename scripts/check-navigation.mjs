import { chromium, expect } from '@playwright/test';
import assert from 'node:assert/strict';

const url = process.env.TEST_URL || 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'chrome' });
const showShot = process.env.VIEWER_SCREENSHOTS === '1';

try {
  for (const [width, height] of [[1440, 900], [1024, 768], [390, 844], [320, 700]]) {
    const desktop = width > 820;
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: !desktop, isMobile: !desktop });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url);
    await expect(page.locator('.work-top').first()).toBeVisible();
    await expect(page.locator('#work-heading')).toHaveCSS('clip-path', 'inset(50%)');
    await expect(page.locator('.work-bottom')).toHaveCSS('flex-direction', 'row');
    await expect(page.locator('.page-loader, .folio-loader, .folio-hero-image')).toHaveCount(0);
    const lead = page.locator('.work-slide').first();
    const screenshot = lead.locator('img');
    await expect.poll(() => screenshot.evaluate(img => img.naturalWidth)).toBe(1440);
    assert(await screenshot.evaluate(img => {
      const rect = img.getBoundingClientRect();
      return rect.y >= 0 && rect.y + rect.height <= innerHeight && rect.width > innerWidth / 2;
    }), 'First project capture must be readable in the initial viewport');
    await expect(page.locator('.work-edge-link')).toHaveCount(5);
    await expect(page.getByRole('button', { name: 'English' })).toHaveCount(0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Horizontal overflow');

    if (showShot) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: `/private/tmp/yb-viewer-${width}.png` });
    }

    if (desktop) {
      const rail = page.locator('.work-rail');
      assert(await rail.evaluate(el => el.scrollWidth > el.clientWidth));
      await lead.hover();
      await page.mouse.wheel(0, 120);
      await expect(page.locator('.work-slide').nth(1)).toHaveAttribute('data-current', 'true');
      assert(await rail.evaluate(el => el.scrollLeft > 100));
      const reply = page.getByRole('link', { name: 'Reply 자세히 보기 (새 탭)', exact: true });
      await reply.focus();
      await page.keyboard.press('ArrowRight');
      await expect(page.getByRole('link', { name: 'Speaki 자세히 보기 (새 탭)', exact: true })).toBeFocused();
      await expect(page.locator('.work-slide').nth(2)).toHaveAttribute('data-current', 'true');
      await expect.poll(() => page.locator('.work-slide').last().evaluate(slide => {
        const rect = slide.getBoundingClientRect();
        return Math.abs(rect.left + rect.width / 2 - innerWidth / 2);
      })).toBeLessThan(3);
    } else {
      await expect(page.locator('.work-rail')).toHaveCSS('display', 'grid');
      await page.locator('.work-slide').last().scrollIntoViewIfNeeded();
      await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
      await expect.poll(() => page.locator('.work-slide').last().locator('img').evaluate(img => img.naturalWidth)).toBe(1440);
    }

    const profile = page.getByRole('button', { name: '프로필', exact: true });
    await profile.click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'LinkedIn' })).toBeVisible();
    await expect(dialog.getByRole('link', { name: 'mineiris@naver.com' })).toHaveAttribute('href', 'mailto:mineiris@naver.com');
    if (showShot && [1440, 390].includes(width)) await page.screenshot({ path: `/private/tmp/yb-profile-${width}.png`, animations: 'disabled' });
    await dialog.getByRole('button', { name: 'English' }).click();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await dialog.getByRole('button', { name: '한국어' }).click();
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
    await expect(profile).toBeFocused();

    await page.getByRole('link', { name: '프로젝트 목록', exact: true }).click();
    await expect(page).toHaveURL(/#projects$/);
    await expect(page.locator('.work-index h1')).toHaveText('프로젝트 목록');
    const popupPromise = page.waitForEvent('popup');
    await page.getByRole('link', { name: 'Run a B 자세히 보기 (새 탭)', exact: true }).click();
    const detail = await popupPromise;
    await expect(detail.locator('.case-hero h1')).toHaveText('Run a B.');
    await detail.close();

    await page.getByRole('link', { name: '논문 기록', exact: true }).click();
    await expect(page.locator('.work-reading h1')).toHaveText('논문 기록');
    await page.getByRole('textbox').fill('Flashattention');
    await expect(page.locator('.work-note-list li')).toHaveCount(3);
    await page.locator('.work-note-list a').first().click();
    await expect(page.locator('.work-reading article')).not.toBeEmpty();
    await expect(page.locator('.work-reading article')).toHaveCSS('color', 'rgb(213, 214, 205)');
    await page.goBack();
    await expect(page.locator('.work-reading h1')).toHaveText('논문 기록');
    await page.goBack();
    await expect(page.locator('.work-index h1')).toHaveText('프로젝트 목록');

    await page.goto(`${url}#contact`);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/#\/$/);
    await expect(page.getByRole('dialog')).toHaveCount(0);
    assert.deepEqual(errors, []);
    console.log(`PASS ${width}: real first-frame capture, project browsing, profile focus, index, case link, reading history`);
    await page.close();
  }

  const reduced = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  await reduced.goto(url);
  await reduced.locator('.work-slide').first().getByRole('link').focus();
  await reduced.keyboard.press('ArrowRight');
  await expect(reduced.locator('.work-slide').nth(1)).toHaveAttribute('data-current', 'true');
  await reduced.getByRole('button', { name: '프로필' }).click();
  await expect(reduced.getByRole('dialog')).toHaveCSS('animation-name', 'none');
  console.log('PASS: reduced motion');
} finally {
  await browser.close();
}
