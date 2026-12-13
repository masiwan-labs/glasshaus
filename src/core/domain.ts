/* An entity's domain ("light" for light.living_room). In a separate module, without DOM:
   the dashboard generator also uses it in Node (scripts/build-dashboard.ts). */
export const domainOf = (id: string | undefined | null): string => String(id || '').split('.')[0];
