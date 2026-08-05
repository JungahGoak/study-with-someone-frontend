import { getTranslation } from '../utils/i18n';
import type { FilterState } from './FilteredVideo';

interface FilterControlsProps {
  filters: FilterState;
  onToggle: () => void;
}

export function FilterControls({ filters, onToggle }: FilterControlsProps) {
  const t = getTranslation();

  return (
    <button
      type="button"
      aria-pressed={filters.sunglasses}
      onClick={onToggle}
      className={`pixel-font text-xs md:text-xs rounded-md border-3 md:border-4 border-white pixel-border px-6 md:px-8 h-10 md:h-10 transition-all duration-100 ${
        filters.sunglasses
          ? 'bg-green-600 text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] translate-x-[2px] translate-y-[2px] md:translate-x-[4px] md:translate-y-[4px]'
          : 'bg-transparent text-white shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] md:shadow-[8px_8px_0px_0px_rgba(0,0,0,0.8)] hover:shadow-[2px_2px_0px_0px_rgba(0,0,0,0.8)] md:hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,0.8)] hover:translate-x-[2px] hover:translate-y-[2px] md:hover:translate-x-[4px] md:hover:translate-y-[4px]'
      }`}
    >
      🕶 {t.sunglassesFilter}
    </button>
  );
}
