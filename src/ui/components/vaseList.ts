import type { I18n } from '../../i18n/i18nService';
import type { FlowerDef } from '../../game/items/flowerCatalog';
import type { Stem } from '../../game/session/bouquetSession';
import { Bindings, el } from './dom';

export interface VaseList {
  element: HTMLElement;
  update(stems: readonly Stem[]): void;
  refresh(): void;
}

/** Stems that look the same (flower, color and height) share one row with a count. */
interface Row {
  key: string;
  stems: Stem[];
}

/** Everything in the vase so far, shown in the side panel. Each row can take one stem out again. */
export function createVaseList(
  doc: Document,
  i18n: I18n,
  pictureOf: (flower: FlowerDef, color: number) => Node,
  actions: { onRemove: (stemId: number) => void; /** Where the keyboard focus goes once the last stem is out. */ focusWhenEmpty: () => void },
): VaseList {
  const b = new Bindings();
  const empty = el(doc, 'p', { className: 'vase-empty' });
  b.text(empty, () => i18n.t('vase.empty'));
  const items = el(doc, 'ul', { className: 'vase-items' });
  const element = el(doc, 'div', { className: 'vase-contents' }, empty, items);
  let rows: Row[] = [];
  /** Each row keeps its picture, because a picture can only be in one place. */
  const pictures = new Map<string, Node>();

  const createRow = (row: Row, focus: boolean) => {
    const { flower, color } = row.stems[0]!;
    const name = i18n.t(flower.nameKey);
    let picture = pictures.get(row.key);
    if (!picture) {
      picture = pictureOf(flower, color);
      pictures.set(row.key, picture);
    }
    const remove = el(doc, 'button', { className: 'vase-remove', attrs: { type: 'button', 'aria-label': i18n.t('vase.remove', { flower: name }) } }, '×');
    remove.dataset['testid'] = `remove-${row.key}`;
    remove.addEventListener('click', () => actions.onRemove(row.stems[row.stems.length - 1]!.id)); // the newest of them
    const size = i18n.t(`height.${row.stems[0]!.size}`);
    const detail = row.stems.length > 1 ? i18n.t('vase.detail', { size, count: row.stems.length }) : size;
    const item = el(
      doc,
      'li',
      { className: 'vase-item' },
      el(doc, 'span', { className: 'vase-item-picture', attrs: { 'aria-hidden': 'true' } }, picture),
      el(doc, 'span', { className: 'vase-item-text' }, el(doc, 'span', { className: 'vase-item-name' }, name), el(doc, 'span', { className: 'vase-item-detail' }, detail)),
      remove,
    );
    if (focus) queueMicrotask(() => remove.focus({ preventScroll: true }));
    return item;
  };

  const render = () => {
    empty.hidden = rows.length > 0;
    // A row that disappears under the keyboard passes the focus on to its neighbor.
    const focused = doc.activeElement instanceof HTMLElement && items.contains(doc.activeElement) ? doc.activeElement.closest('li') : null;
    const focusIndex = focused ? [...items.children].indexOf(focused) : -1;
    const focusKey = focused ? focused.querySelector<HTMLElement>('.vase-remove')?.dataset['testid'] : undefined;
    const keyed = rows.findIndex((r) => `remove-${r.key}` === focusKey);
    const target = focusIndex < 0 ? -1 : keyed >= 0 ? keyed : Math.min(focusIndex, rows.length - 1);
    items.replaceChildren(...rows.map((row, i) => createRow(row, i === target)));
    if (focusIndex >= 0 && target < 0) actions.focusWhenEmpty();
    for (const key of pictures.keys()) if (!rows.some((r) => r.key === key)) pictures.delete(key);
  };

  render();

  return {
    element,
    update(stems) {
      const byKey = new Map<string, Row>();
      for (const stem of stems) {
        const key = `${stem.flower.id}-${stem.color}-${stem.size}`;
        const row = byKey.get(key) ?? { key, stems: [] };
        row.stems.push(stem);
        byKey.set(key, row);
      }
      rows = [...byKey.values()];
      render();
    },
    refresh() {
      b.refresh();
      render();
    },
  };
}
