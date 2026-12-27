import { useState, useMemo, useEffect } from 'react';
import { Helmet } from 'react-helmet-async';
import Layout from '../components/layout';
import LocationCard from '../components/locationCard';
import FilterPanel from '../components/FilterPanel';
import { useTranslation } from '../i18n/LanguageProvider';
import api from '../api';
import { mapHouseToListing } from '../houseUtils';
import { useCurrency } from '../CurrencyProvider';
import { convertCurrency } from '../currencyUtils';
import '../styles/home.css';

export default function Home() {
  const { t, lang } = useTranslation();
  const { displayCurrency, exchangeRates } = useCurrency();
  const [houses, setHouses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [filters, setFilters] = useState({
    searchTerm: '',
    location: '',
    minPrice: '',
    maxPrice: '',
  });

  useEffect(() => {
    let isActive = true;

    const loadHouses = async () => {
      try {
        const { data } = await api.get('/api/houses');
        if (!Array.isArray(data)) {
          throw new Error('Invalid houses response');
        }
        if (isActive) setHouses(data);
      } catch (error) {
        console.error('Failed to load houses:', error);
        if (isActive) setLoadError(true);
      } finally {
        if (isActive) setIsLoading(false);
      }
    };

    loadHouses();
    return () => {
      isActive = false;
    };
  }, []);

  const Logements = useMemo(
    () => houses.map((house) => mapHouseToListing(house, lang, t)),
    [houses, lang, t]
  );
  const normalizedSearchTerm = filters.searchTerm.trim().toLowerCase();

  const filteredLogements = useMemo(() => {
    return Logements.filter((item) => {
      const searchMatch =
        !normalizedSearchTerm ||
        item.title.toLowerCase().includes(normalizedSearchTerm) ||
        item.description.toLowerCase().includes(normalizedSearchTerm) ||
        item.location.toLowerCase().includes(normalizedSearchTerm) ||
        (item.tags && item.tags.some((tag) => typeof tag === 'string' && tag.toLowerCase().includes(normalizedSearchTerm)));

      const locationMatch =
        !filters.location ||
        item.location.toLowerCase() === filters.location.toLowerCase();

      const minPrice = Number(filters.minPrice);
      const maxPrice = Number(filters.maxPrice);
      const convertedPrice = convertCurrency(
        item.price,
        item.currency || 'TND',
        displayCurrency,
        exchangeRates
      );
      const priceMatch =
        (!filters.minPrice && !filters.maxPrice) ||
        (convertedPrice !== null &&
          (!filters.minPrice || convertedPrice >= minPrice) &&
          (!filters.maxPrice || convertedPrice <= maxPrice));

      return searchMatch && locationMatch && priceMatch;
    });
  }, [Logements, filters, normalizedSearchTerm, displayCurrency, exchangeRates]);

  const locationOptions = useMemo(
    () => Array.from(
      new Set(Logements.map((item) => item.location).filter(Boolean))
    ),
    [Logements]
  );

  return (
    <Layout>
      <Helmet>
        <title>{t('home.helmetTitle')}</title>
        <meta name="description" content={t('home.helmetDescription')} />
        <meta name="keywords" content={t('home.helmetKeywords')} />
        <link rel="canonical" href="https://www.ekrilly-immo.com/" />
      </Helmet>

      <div className="home">
        <section className="ramadan-promo-banner" aria-label={t('home.ramadanPromoTitle')}>
          <div>
            <span>{t('home.ramadanPromoEyebrow')}</span>
            <h2>{t('home.ramadanPromoTitle')}</h2>
            <p>{t('home.ramadanPromoDescription')}</p>
          </div>
          <strong>{t('home.ramadanPromoDiscount')}</strong>
        </section>
        <section className="home-hero">
          <div className="home-hero__content">
            <span className="home-hero__eyebrow">Ekrilly Immo</span>
            <h1>{t('home.title')}</h1>
            <p>{t('home.heroSubtitle')}</p>
          </div>
          <FilterPanel
            filters={filters}
            onFilterChange={setFilters}
            locations={locationOptions}
          />
        </section>

        <section className="home-listings">
          <div className="home-listings__heading">
            <div>
              <span>{t('home.featuredEyebrow')}</span>
              <h2>{t('home.featuredListings')}</h2>
            </div>
            {!isLoading && !loadError && (
              <p>{filteredLogements.length} {t('home.availableListings')}</p>
            )}
          </div>
          <div className="card-container">
          {isLoading && <p role="status">{t('home.loadingListings')}</p>}
          {loadError && <p role="alert">{t('home.listingsError')}</p>}
          <div className="locations-grid">
            {filteredLogements.map((item) => (
              <LocationCard logement={item} key={item.id} />
            ))}
          </div>
          {!isLoading && !loadError && filteredLogements.length === 0 && (
            <p>{t('home.noListings')}</p>
          )}
          </div>
        </section>
      </div>
    </Layout>
  );
}
