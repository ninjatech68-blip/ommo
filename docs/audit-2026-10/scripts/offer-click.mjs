// Click the n-th offer group the way a visitor does. In scroll mode (>= 64em) the visible target is the
// blue .offer__pill overlay; otherwise the .offer__trigger button.
export async function clickOffer(page, n = 1) {
  const item = page.locator('.offer__item').nth(n);
  await item.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  const pill = item.locator('.offer__pill');
  if (await pill.count() && await pill.isVisible()) {
    const r = await pill.boundingBox();
    return page.mouse.click(r.x + Math.min(r.width / 2, 36), r.y + r.height / 2);
  }
  return item.locator('button.offer__trigger').click();
}
