export const supportedCurrencies = ['EUR', 'USD', 'TND'];

export const isValidUsdRates = (rates) =>
  rates &&
  supportedCurrencies.every((currency) =>
    Number.isFinite(rates[currency]) && rates[currency] > 0
  ) &&
  rates.USD === 1;

export const convertCurrency = (amount, fromCurrency, toCurrency, usdRates) => {
  if (amount === null || amount === undefined || amount === '') return null;

  const numericAmount = Number(amount);
  if (
    !Number.isFinite(numericAmount) ||
    !supportedCurrencies.includes(fromCurrency) ||
    !supportedCurrencies.includes(toCurrency)
  ) {
    return null;
  }

  if (fromCurrency === toCurrency) return numericAmount;
  if (!isValidUsdRates(usdRates)) return null;

  return (numericAmount / usdRates[fromCurrency]) * usdRates[toCurrency];
};

export const formatCurrency = (amount, currency, lang) => {
  const locales = {
    ar: 'ar-TN',
    en: 'en-US',
    fr: 'fr-TN',
  };

  return new Intl.NumberFormat(locales[lang] || 'en-US', {
    style: 'currency',
    currency,
    currencyDisplay: 'code',
  }).format(amount);
};
