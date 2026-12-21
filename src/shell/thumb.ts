/* ------------------------------------------------------------------ */
/* A scroll thumb drawn by Glasshaus                                    */
/* ------------------------------------------------------------------ */
/* Browsers draw scroll bars their own way (thick on Android, none on iOS, grey on a PC) and a theme
   can't restyle them everywhere. So, where the shell restyles a list, the browser's bar is hidden
   (by the rule's CSS) and this thin line takes its place: invisible at rest, it shows while the
   list scrolls or the mouse is over it, then fades out. It lives in the component's shadow root,
   next to the list, and is removed when the rule is taken back. */

const CSS = `
  .gh-thumb { position: absolute; z-index: 5; width: 3px; border-radius: 3px; pointer-events: none;
    background: color-mix(in srgb, var(--gh-text, #fff) 22%, transparent);
    opacity: 0; transition: opacity .35s ease; }
  .gh-thumb.on { opacity: 1; transition-duration: .12s; }
  @media (prefers-reduced-motion: reduce) { .gh-thumb, .gh-thumb.on { transition: none; } }`;

/** How long the thumb stays after the list stops moving */
const LINGER = 1000;
const MIN = 28;

interface Thumb { el: HTMLElement; list: HTMLElement; off: () => void }
const thumbs = new WeakMap<ShadowRoot, Thumb>();
let sheet: CSSStyleSheet | undefined;

const place = (t: Thumb) => {
  const { el, list } = t;
  const { scrollTop, scrollHeight, clientHeight } = list;
  if (scrollHeight <= clientHeight + 1) { el.style.display = 'none'; return; }
  el.style.display = '';
  const box = list.getBoundingClientRect();
  const parent = (el.offsetParent ?? list.offsetParent)?.getBoundingClientRect();
  if (!parent) return;
  const track = clientHeight - 12;
  const h = Math.max(MIN, (track * clientHeight) / scrollHeight);
  const y = ((track - h) * scrollTop) / (scrollHeight - clientHeight);
  el.style.height = `${h}px`;
  el.style.top = `${box.top - parent.top + 6 + y}px`;
  el.style.left = `${box.right - parent.left - 7}px`;
};

/** Puts a thumb on `list` (inside the shadow root `sr`); does nothing if it is already there */
export const addThumb = (sr: ShadowRoot, list: HTMLElement): void => {
  const had = thumbs.get(sr);
  if (had?.list === list && had.el.isConnected) return;
  had?.off();
  if (!sheet) { sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); }
  if (!sr.adoptedStyleSheets.includes(sheet)) sr.adoptedStyleSheets = [...sr.adoptedStyleSheets, sheet];
  const el = document.createElement('div');
  el.className = 'gh-thumb';
  el.setAttribute('aria-hidden', 'true');
  list.after(el);
  let timer = 0;
  let hover = false;
  const t: Thumb = { el, list, off: () => {} };
  const show = () => {
    place(t);
    el.classList.add('on');
    clearTimeout(timer);
    if (!hover) timer = window.setTimeout(() => el.classList.remove('on'), LINGER);
  };
  const enter = () => { hover = true; show(); };
  const leave = () => { hover = false; show(); };
  list.addEventListener('scroll', show, { passive: true });
  list.addEventListener('mouseenter', enter);
  list.addEventListener('mouseleave', leave);
  t.off = () => {
    clearTimeout(timer);
    list.removeEventListener('scroll', show);
    list.removeEventListener('mouseenter', enter);
    list.removeEventListener('mouseleave', leave);
    el.remove();
    thumbs.delete(sr);
  };
  thumbs.set(sr, t);
  place(t);
};

/** Takes the thumb (and its sheet) back from the shadow root */
export const removeThumb = (sr: ShadowRoot): void => {
  thumbs.get(sr)?.off();
  if (sheet && sr.adoptedStyleSheets.includes(sheet)) sr.adoptedStyleSheets = sr.adoptedStyleSheets.filter((x) => x !== sheet);
};
