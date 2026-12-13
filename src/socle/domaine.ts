/* Domaine d'une entité (« light » pour light.salon). Dans un module à part, sans DOM :
   le générateur de tableau de bord s'en sert aussi dans Node (scripts/build-dashboard.ts). */
export const domainOf = (id: string | undefined | null): string => String(id || '').split('.')[0];
