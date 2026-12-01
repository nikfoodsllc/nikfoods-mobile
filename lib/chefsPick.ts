import { collectDishes, type SearchCell } from '@/lib/menuSearch';
import type { CategoryDisplay } from '@/lib/homeMenu';

/**
 * The Chef's Pick row on Home: the dishes the admin marked (Food Items > Chef's Pick = Yes) that are on the menu right now,
 * each once. A dish that is also listed in a flat (anytime) category is shown from there: no day on the card, and adding it asks
 * which day, like any flat dish. A dish that is only on a day-wise menu is shown on its earliest open day (the card says which day).
 * Only what the menu itself lists is shown; an unavailable item, and a day that is closed for ordering, are left out.
 */
export function chefsPickCells(sections: Array<{ name: string; category: CategoryDisplay | null }>, isClosed: (cell: SearchCell) => boolean = () => false): SearchCell[] {
  const groups = collectDishes(sections, (item) => item.chefsPick === true && item.available !== false);
  // the flat (anytime) listing of each dish, when it has one
  const flatCell = new Map<string, SearchCell>();
  for (const group of groups) for (const cell of group.cells) if (!cell.dayGroup && !flatCell.has(cell.item._id)) flatCell.set(cell.item._id, cell);
  const seen = new Set<string>();
  const out: SearchCell[] = [];
  for (const group of groups) {
    for (const cell of group.cells) {
      if (seen.has(cell.item._id)) continue;
      const pick = flatCell.get(cell.item._id) ?? cell;
      if (isClosed(pick)) continue;
      seen.add(cell.item._id);
      out.push(pick);
    }
  }
  return out;
}
