import { toTableclothId, type TableclothId } from '../game/items/tablecloths';
import type { WorkbenchWorld } from '../game/worlds/workbench/workbenchWorld';
import type { I18n } from '../i18n/i18nService';
import type { Screen, ScreenManager } from '../ui/screenManager';
import { createTableclothPicker } from '../ui/screens/tableclothPicker';

/**
 * Wires the tablecloth picker to the save and the workbench: lays the saved cloth (or the bare bench)
 * on the table now, and changes it, and remembers it, whenever the player picks another.
 */
export function createTableclothChoice(
  doc: Document,
  i18n: I18n,
  world: WorkbenchWorld,
  screens: ScreenManager,
  saved: () => string,
  remember: (id: TableclothId) => void,
): Screen {
  const current = () => toTableclothId(saved());
  world.setTablecloth(current());
  return createTableclothPicker(doc, i18n, current, {
    onPick: (id) => {
      remember(id);
      world.setTablecloth(id);
    },
    onClose: () => screens.popModal(),
  });
}
