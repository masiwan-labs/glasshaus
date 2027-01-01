/* ------------------------------------------------------------------ */
/* Lit helpers: short / long press on an element, and clicks that      */
/* don't bubble up to the card                                         */
/* ------------------------------------------------------------------ */
import { noChange } from 'lit';
import { Directive, directive, PartType, type ElementPart, type PartInfo } from 'lit/directive.js';
import { bindPress, stop } from './utils.ts';

/* Short press, long press and keyboard (see bindPress), wired only once on the element:
   on each render, only the actions are replaced (they always read the current configuration).
   Usage: <div class="press" ${press(() => …, () => …)}> */
class PressDirective extends Directive {
  private branch?: Element;
  private tap?: (e: Event) => void;
  private hold?: (() => void) | null;
  constructor(part: PartInfo) {
    super(part);
    if (part.type !== PartType.ELEMENT) throw new Error('press() must be placed on an element');
  }
  render(_tap?: (e: Event) => void, _hold?: (() => void) | null) { return noChange; }
  update(part: ElementPart, [tap, hold]: Parameters<this['render']>) {
    this.tap = tap; this.hold = hold;
    if (this.branch !== part.element) {
      this.branch = part.element;
      /* Without a long-press action, nothing happens on long press (like bindPress without onHold) */
      bindPress(part.element as HTMLElement, (e) => this.tap?.(e), () => { if (this.hold) this.hold(); });
    }
    return noChange;
  }
}
export const press = directive(PressDirective);

/* Presses on this element (a button inside a clickable card) don't trigger the card's action */
class StopDirective extends Directive {
  private branch?: Element;
  render() { return noChange; }
  update(part: ElementPart) {
    if (this.branch !== part.element) { this.branch = part.element; stop(part.element as HTMLElement); }
    return noChange;
  }
}
export const stopEvents = directive(StopDirective);

/* Slider of the details panel: dragging the finger (or the keyboard arrows) sets a value from 0 to 100.
   at: value under the finger; show: displays the value during the gesture; end / keyboard: sends the chosen value. */
export interface SliderActions {
  at: (el: HTMLElement, e: PointerEvent) => number;
  show: (el: HTMLElement, v: number) => void;
  startIdx: () => void;
  endIdx: (v: number) => void;
  keyboardInput: (v: number) => void;
}
class SliderDirective extends Directive {
  private branch?: Element;
  private actions!: SliderActions;
  render(_actions: SliderActions) { return noChange; }
  update(part: ElementPart, [actions]: Parameters<this['render']>) {
    this.actions = actions;
    const el = part.element as HTMLElement;
    if (this.branch !== el) {
      this.branch = el;
      let cur: number | null = null;
      el.addEventListener('pointerdown', (e) => { this.actions.startIdx(); el.setPointerCapture(e.pointerId); cur = this.actions.at(el, e); this.actions.show(el, cur); });
      el.addEventListener('pointermove', (e) => { if (cur == null) return; cur = this.actions.at(el, e); this.actions.show(el, cur); });
      const end = () => { if (cur == null) return; const v = cur; cur = null; this.actions.endIdx(v); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('keydown', (e) => {
        const now = parseFloat(el.style.getPropertyValue('--v')) || 0;
        const delta = ({ ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 } as Record<string, number>)[e.key];
        if (delta) { e.preventDefault(); const v = Math.max(0, Math.min(100, now + delta)); this.actions.show(el, v); this.actions.keyboardInput(v); }
      });
    }
    return noChange;
  }
}
export const slider = directive(SliderDirective);

/* Reading a curve: the bead follows the finger from left to right (at: 0 to 1), and the arrows move it one step.
   Up and down still scrolls the page (touch-action: pan-y). */
export interface ReadActions { at: (f: number) => void; step: (by: number) => void; end?: () => void }
class ReadDirective extends Directive {
  private branch?: Element;
  private actions!: ReadActions;
  render(_actions: ReadActions) { return noChange; }
  update(part: ElementPart, [actions]: Parameters<this['render']>) {
    this.actions = actions;
    const el = part.element as HTMLElement;
    if (this.branch !== el) {
      this.branch = el;
      let held = false;
      const go = (e: PointerEvent) => { const r = el.getBoundingClientRect(); this.actions.at(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))); };
      el.addEventListener('pointerdown', (e) => { held = true; el.setPointerCapture(e.pointerId); go(e); });
      el.addEventListener('pointermove', (e) => { if (held) go(e); });
      const end = () => { if (held) { held = false; this.actions.end?.(); } };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('keydown', (e) => {
        const by = ({ ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 } as Record<string, number>)[e.key];
        if (by) { e.preventDefault(); this.actions.step(by); }
      });
    }
    return noChange;
  }
}
export const reading = directive(ReadDirective);
