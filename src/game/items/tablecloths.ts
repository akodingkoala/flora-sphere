/** Cloths the player can lay on the workbench. IDs are stable: they are kept in the save. */
export type TableclothId = 'none' | 'blue-daisy' | 'cream-damask' | 'pink-tulip';

export interface TableclothDef {
  id: TableclothId;
  nameKey: string;
}

export const TABLECLOTHS: readonly TableclothDef[] = [
  { id: 'none', nameKey: 'tablecloth.none' },
  { id: 'blue-daisy', nameKey: 'tablecloth.blueDaisy' },
  { id: 'cream-damask', nameKey: 'tablecloth.creamDamask' },
  { id: 'pink-tulip', nameKey: 'tablecloth.pinkTulip' },
];

/** Everyone starts with the bare wooden bench. */
export const DEFAULT_TABLECLOTH: TableclothId = 'none';

/** A saved ID, or the default when it is missing or no longer offered. */
export function toTableclothId(saved: string | null | undefined): TableclothId {
  return TABLECLOTHS.find((cloth) => cloth.id === saved)?.id ?? DEFAULT_TABLECLOTH;
}
