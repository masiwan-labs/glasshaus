/* The navigation bars on the page: the microphone (shell/voice.ts) sits beside the one that shows */
export const bars = new Set<HTMLElement>();

/* Held at the bottom of the screen: a floating bar, or one in the footer of a sections view */
const held = (from: Element): boolean => {
  for (let el: Element | null = from; el; el = el.assignedSlot || el.parentElement || (el.getRootNode() as ShadowRoot).host || null) {
    const p = getComputedStyle(el).position;
    if (p === 'fixed' || p === 'sticky') return true;
    if (el.localName === 'hui-root') return false;
  }
  return false;
};
/** The bar at the bottom of the screen and its place, or null: none on this page */
export const bottomBar = (): { el: HTMLElement; place(): DOMRect } | null => {
  for (const el of bars) {
    const nav = el.shadowRoot?.querySelector('nav');
    const r = nav?.getBoundingClientRect();
    if (r?.width && r.top > innerHeight / 2 && r.bottom <= innerHeight + 1 && held(nav!)) return { el, place: () => nav!.getBoundingClientRect() };
  }
  return null;
};
