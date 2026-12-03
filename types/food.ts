/**
 * Food Item Interface
 */
export interface FoodItem {
  _id: string;
  name: string;
  description?: string;
  price: number;
  url: string; // API returns 'url' property for food item images
  /** More photos of the dish (main photo first); only present when there is more than one */
  images?: string[];
  category: string;
  veg: boolean;
  /** allergens the dish contains (keys of lib/allergens.ts); missing or empty = none */
  allergens?: string[];
  available: boolean;
  /** Chef's Pick: marked in the admin; shown in the Chef's Pick row on Home */
  chefsPick?: boolean;
  /** offered at checkout ("Room for one more?") when not already in the cart */
  upsell?: boolean;
  /** the item has a special instructions box (set in the admin; off unless Yes) */
  allowInstructions?: boolean;
  /** the order limit was reached: the item shows Out of stock and cannot be ordered (available is false too) */
  soldOut?: boolean;
  /** what is left of an item with an order limit, in `stockBase` (units, or ounces); missing when there is no limit */
  stockRemaining?: number;
  stockBase?: 'units' | 'oz';
  isDraft?: boolean;
  availableWeekDays?: string[];
  portions?: string[];
  portionPrices?: number[];
  customizations?: Customization[];
  isEcoFriendlyContainer?: boolean;
  ecoContainerCharge?: number;
  hasSpiceLevel?: boolean;
  spiceLevel?: string[];
  /** Combos: 'inherit' / 'combo' = a spice level is asked for each picked item that has spice levels (see lib/comboSpice.ts) */
  spiceMode?: 'inherit' | 'combo';
  hasCombo?: boolean;
  sections?: ComboSection[];
  /** Set when item is FLAT-tagged to a sub-category under a day-wise parent */
  subCategoryId?: string;
  subCategoryName?: string;
  /** All FLAT sub-category tags when an item belongs to multiple sub-categories */
  subCategoryIds?: string[];
  subCategoryNames?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Combo Section Interface
 */
export interface ComboSection {
  _id: string;
  title: string;
  description?: string;
  selectedItems: SelectedComboItem[];
  minSelection: number;
  maxSelection: number;
  isRequired: boolean;
  /** Whether the combo's spice level applies to this section (missing = all but staples/breads) */
  takesSpice?: boolean;
  /** The customer picks this section's spice level separately (see lib/comboSpice.ts) */
  ownSpice?: boolean;
}

/**
 * Selected Combo Item Interface
 */
export interface SelectedComboItem {
  _id: string;
  item: {
    _id: string;
    name: string;
    description?: string;
    price: number;
    veg: boolean;
    url: string;
    /** The item's own spice setup (used by combos with a spice mode) */
    hasSpiceLevel?: boolean;
    spiceLevel?: string[];
    /** the item's order limit was reached: the option shows Out of stock and cannot be picked */
    soldOut?: boolean;
  };
  portion?: string;
  /** How many of this item come with one combo (missing = 1) */
  quantity?: number;
  price: number;
  portionId: string;
  isDefault: boolean;
}

/**
 * Food Category Interface
 */
export interface FoodCategory {
  _id: string;
  name: string;
  description?: string;
  imageUrl: string;
  order?: number;
  isActive: boolean;
  listingType?: CategoryListingType;
  dayWiseItems?: CategoryDayWiseItem[];
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Customization Option Interface
 */
export interface Customization {
  _id: string;
  name: string;
  options: CustomizationOption[];
  isRequired: boolean;
  maxSelections?: number;
}

/**
 * Customization Option Interface
 */
export interface CustomizationOption {
  _id: string;
  name: string;
  price: number;
  isAvailable: boolean;
}

/**
 * Category Listing Type Union
 */
export type CategoryListingType = 'flat' | 'day-wise';

/**
 * Category Day Wise Item Interface
 */
export interface CategoryDayWiseItem {
  day: string;
  items: string[];
}

/**
 * Day Key Type
 */
export type DayKey = string;

/**
 * List Response Interface (for paginated responses)
 */
export interface IListResponse<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}
