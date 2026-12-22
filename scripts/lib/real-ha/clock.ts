// A signed-in page on the real clock. The page of the other checks runs on a frozen one (two days ahead, for identical
// screenshots), and so does every page of its browser context: this one gets a context of its own.
export async function realClockPage(main, viewport = { width: 412, height: 860 }) {
  const tokens = await main.evaluate(() => localStorage.getItem('hassTokens'));
  const context = await main.context().browser().newContext({ viewport, locale: 'en-GB' });
  await context.addInitScript((t) => localStorage.setItem('hassTokens', t), tokens);
  return context.newPage();
}
