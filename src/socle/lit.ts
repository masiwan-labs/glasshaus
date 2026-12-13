/* ------------------------------------------------------------------ */
/* Outils Lit : appui court / long sur un élément, et clics qui ne     */
/* remontent pas jusqu'à la card                                       */
/* ------------------------------------------------------------------ */
import { noChange } from 'lit';
import { Directive, directive, PartType, type ElementPart, type PartInfo } from 'lit/directive.js';
import { bindPress, stop } from './outils.ts';

/* Appui court, appui long et clavier (voir bindPress), branchés une seule fois sur l'élément :
   à chaque rendu, seules les actions sont remplacées (elles lisent toujours la configuration à jour).
   Usage : <div class="press" ${appui(() => …, () => …)}> */
class AppuiDirective extends Directive {
  private branche?: Element;
  private tap?: (e: Event) => void;
  private hold?: (() => void) | null;
  constructor(part: PartInfo) {
    super(part);
    if (part.type !== PartType.ELEMENT) throw new Error('appui() se place sur un élément');
  }
  render(_tap?: (e: Event) => void, _hold?: (() => void) | null) { return noChange; }
  update(part: ElementPart, [tap, hold]: Parameters<this['render']>) {
    this.tap = tap; this.hold = hold;
    if (this.branche !== part.element) {
      this.branche = part.element;
      /* Sans action d'appui long, rien ne se passe à l'appui long (comme bindPress sans onHold) */
      bindPress(part.element as HTMLElement, (e) => this.tap?.(e), () => { if (this.hold) this.hold(); });
    }
    return noChange;
  }
}
export const appui = directive(AppuiDirective);

/* Les appuis sur cet élément (bouton dans une card cliquable) ne déclenchent pas l'action de la card */
class ArretDirective extends Directive {
  private branche?: Element;
  render() { return noChange; }
  update(part: ElementPart) {
    if (this.branche !== part.element) { this.branche = part.element; stop(part.element as HTMLElement); }
    return noChange;
  }
}
export const arret = directive(ArretDirective);

/* Curseur du panneau de détails : glisser le doigt (ou les flèches du clavier) règle une valeur de 0 à 100.
   at : valeur sous le doigt ; show : affiche la valeur pendant le geste ; fin / clavier : envoie la valeur choisie. */
export interface ActionsCurseur {
  at: (el: HTMLElement, e: PointerEvent) => number;
  show: (el: HTMLElement, v: number) => void;
  debut: () => void;
  fin: (v: number) => void;
  clavier: (v: number) => void;
}
class CurseurDirective extends Directive {
  private branche?: Element;
  private actions!: ActionsCurseur;
  render(_actions: ActionsCurseur) { return noChange; }
  update(part: ElementPart, [actions]: Parameters<this['render']>) {
    this.actions = actions;
    const el = part.element as HTMLElement;
    if (this.branche !== el) {
      this.branche = el;
      let cur: number | null = null;
      el.addEventListener('pointerdown', (e) => { this.actions.debut(); el.setPointerCapture(e.pointerId); cur = this.actions.at(el, e); this.actions.show(el, cur); });
      el.addEventListener('pointermove', (e) => { if (cur == null) return; cur = this.actions.at(el, e); this.actions.show(el, cur); });
      const end = () => { if (cur == null) return; const v = cur; cur = null; this.actions.fin(v); };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.addEventListener('keydown', (e) => {
        const now = parseFloat(el.style.getPropertyValue('--v')) || 0;
        const delta = ({ ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5 } as Record<string, number>)[e.key];
        if (delta) { e.preventDefault(); const v = Math.max(0, Math.min(100, now + delta)); this.actions.show(el, v); this.actions.clavier(v); }
      });
    }
    return noChange;
  }
}
export const curseur = directive(CurseurDirective);
