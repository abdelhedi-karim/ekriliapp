import { useTranslation } from '../i18n/LanguageProvider';
import { useCurrency } from '../CurrencyProvider';

export default function FilterPanel({ filters, onFilterChange, locations }) {
  const { t } = useTranslation();
  const { displayCurrency } = useCurrency();

  const handleChange = (field, value) => {
    onFilterChange({
      ...filters,
      [field]: value,
    });
  };

  return (
    <div className="filter-panel">
      <div className="filter-row">
        <div className="filter-group">
          <label htmlFor="searchTerm">{t('search.label')}</label>
          <input
            id="searchTerm"
            type="text"
            placeholder={t('search.placeholder')}
            value={filters.searchTerm}
            onChange={(e) => handleChange('searchTerm', e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label htmlFor="location">{t('filter.location')}</label>
          <select
            id="location"
            value={filters.location}
            onChange={(e) => handleChange('location', e.target.value)}
          >
            <option value="">{t('filter.allLocations')}</option>
            {locations.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
        </div>

      

        <div className="filter-group">
          <label>{t('filter.price')} ({displayCurrency})</label>
          <div className="price-row">
            <input
              type="number"
              min="0"
              placeholder={t('filter.min')}
              value={filters.minPrice}
              onChange={(e) => handleChange('minPrice', e.target.value)}
            />
            <input
              type="number"
              min="0"
              placeholder={t('filter.max')}
              value={filters.maxPrice}
              onChange={(e) => handleChange('maxPrice', e.target.value)}
            />
          </div>
        </div>
        <button
          type="button"
          className="filter-search-button"
          onClick={() => document.querySelector('.home-listings')?.scrollIntoView({ behavior: 'smooth' })}
        >
          {t('search.action')}
        </button>
      </div>
    </div>
  );
}
