/* ------------------------------------------------------------------ */
/* Content that fades out under a title bar                             */
/* ------------------------------------------------------------------ */
/* Home Assistant's pages scroll in an area that starts just below their title bar, where the content
   is cut sharply. The shell's rules move that area down a little and fade its top edge, like on the
   dashboards (FADE in shell.ts). At rest nothing must be faded, so the area is only marked once it
   has scrolled; the sheet of the rule does the rest, and without it the mark changes nothing. */

const SCROLLED = 'gh-scrolled';

/** Style of a scrolled area, for the rules: its content fades in over the first 30 pixels */
export const fadeCss = (selector: string): string => {
  const mask = 'linear-gradient(transparent, rgba(0, 0, 0, .5) 10px, rgba(0, 0, 0, .85) 20px, #000 30px)';
  return `:is(${selector})[${SCROLLED}] { mask-image: ${mask}; -webkit-mask-image: ${mask}; }`;
};

const followed = new WeakSet<Element>();

/** Marks the areas matching `selector` in the shadow root `sr` while they are scrolled; cheap to run again, as pages change their lists */
export const followScroll = (sr: ShadowRoot, selector: string): void => {
  for (const area of sr.querySelectorAll(selector)) {
    if (followed.has(area)) continue;
    followed.add(area);
    const mark = () => { area.toggleAttribute(SCROLLED, area.scrollTop > 0); };
    area.addEventListener('scroll', mark, { passive: true });
    mark();
  }
};
