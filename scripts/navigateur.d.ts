// Ce que les scripts de test trouvent dans les pages qu'ils pilotent (démo, site, vrai Home Assistant) :
// objets de Home Assistant et de la démo, non typés.
export {};
declare global {
  interface Window {
    GLASS_DASHBOARD?: any;
    GLASS_CONFIGURATEUR?: any;
    __glassHass?: any;
    __glassOpenEditor?: any;
    __feuilleMasque?: any;
    [cle: `__${string}`]: any;
  }
  interface Element {
    /** L'objet hass de Home Assistant (ou de la démo), posé sur ses éléments */
    hass?: any;
    __hass?: any;
  }
  interface Node {
    assignedSlot?: HTMLSlotElement | null;
    host?: Element;
  }
}
