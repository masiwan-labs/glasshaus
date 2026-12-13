// What the test scripts find in the pages they drive (demo, site, real Home Assistant):
// Home Assistant and demo objects, untyped.
export {};
declare global {
  interface Window {
    GLASSHAUS_DASHBOARD?: any;
    GLASSHAUS_CONFIGURATOR?: any;
    __glasshausHass?: any;
    __glasshausOpenEditor?: any;
    __maskSheet?: any;
    [key: `__${string}`]: any;
  }
  interface Element {
    /** The hass object of Home Assistant (or of the demo), set on its elements */
    hass?: any;
    __hass?: any;
  }
  interface Node {
    assignedSlot?: HTMLSlotElement | null;
    host?: Element;
  }
}
