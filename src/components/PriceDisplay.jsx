import React from 'react';
import { useTranslation } from '../i18n/LanguageProvider';
import { useCurrency } from '../CurrencyProvider';
import { convertCurrency, formatCurrency, supportedCurrencies } from '../currencyUtils';

const PriceDisplay = ({ price, currency, className, style }) => {
  const { displayCurrency, exchangeRates } = useCurrency();
  const { lang, t } = useTranslation();
  const sourceCurrency = supportedCurrencies.includes(currency) ? currency : 'TND';
  const convertedPrice = convertCurrency(
    price,
    sourceCurrency,
    displayCurrency,
    exchangeRates
  );
  const shownCurrency = convertedPrice === null ? sourceCurrency : displayCurrency;
  const shownPrice = convertedPrice === null ? Number(price) : convertedPrice;

  return (
    <div className={className} style={style}>
      {t('listing.priceLabel')}: {formatCurrency(shownPrice, shownCurrency, lang)}
    </div>
  );
};

export default PriceDisplay;
