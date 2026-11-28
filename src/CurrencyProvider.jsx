import React, { createContext, useContext, useEffect, useState } from 'react';
import { isValidUsdRates, supportedCurrencies } from './currencyUtils';

const CurrencyContext = createContext(null);
const RATE_URL = 'https://open.er-api.com/v6/latest/USD';
const RATE_CACHE_KEY = 'house_currency_rates_usd_v1';
const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

const readCachedRates = () => {
  try {
    const cachedValue = window.localStorage.getItem(RATE_CACHE_KEY);
    if (!cachedValue) return null;

    const cached = JSON.parse(cachedValue);
    if (cached.expiresAt > Date.now() && isValidUsdRates(cached.rates)) {
      return cached.rates;
    }
  } catch (error) {
    console.warn('Could not read cached currency rates:', error);
  }

  return null;
};

const cacheRates = (rates, expiresAt) => {
  try {
    window.localStorage.setItem(
      RATE_CACHE_KEY,
      JSON.stringify({ rates, expiresAt })
    );
  } catch (error) {
    console.warn('Could not cache currency rates:', error);
  }
};

const getSavedCurrency = () => {
  try {
    const savedCurrency = window.localStorage.getItem('displayCurrency');
    return supportedCurrencies.includes(savedCurrency) ? savedCurrency : 'TND';
  } catch (error) {
    console.warn('Could not read display currency preference:', error);
    return 'TND';
  }
};

export const CurrencyProvider = ({ children }) => {
  const [displayCurrency, setDisplayCurrency] = useState(getSavedCurrency);
  const [exchangeRates, setExchangeRates] = useState(null);
  const [rateStatus, setRateStatus] = useState('loading');

  useEffect(() => {
    let isActive = true;

    const loadRates = async () => {
      const cachedRates = readCachedRates();
      if (cachedRates) {
        if (isActive) {
          setExchangeRates(cachedRates);
          setRateStatus('ready');
        }
        return;
      }

      try {
        const response = await fetch(RATE_URL);
        if (!response.ok) {
          throw new Error(`Exchange-rate request failed: ${response.status}`);
        }

        const result = await response.json();
        if (
          result.result !== 'success' ||
          result.base_code !== 'USD' ||
          !isValidUsdRates(result.rates)
        ) {
          throw new Error('Exchange-rate service returned invalid rates.');
        }

        const nextUpdate = Number(result.time_next_update_unix) * 1000;
        const expiresAt = Number.isFinite(nextUpdate) && nextUpdate > Date.now()
          ? nextUpdate
          : Date.now() + DAY_IN_MILLISECONDS;

        cacheRates(result.rates, expiresAt);
        if (isActive) {
          setExchangeRates(result.rates);
          setRateStatus('ready');
        }
      } catch (error) {
        console.error('Failed to load currency exchange rates:', error);
        if (isActive) setRateStatus('error');
      }
    };

    loadRates();
    return () => {
      isActive = false;
    };
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem('displayCurrency', displayCurrency);
    } catch (error) {
      console.warn('Could not save display currency preference:', error);
    }
  }, [displayCurrency]);

  return (
    <CurrencyContext.Provider
      value={{ displayCurrency, setDisplayCurrency, exchangeRates, rateStatus }}
    >
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (!context) {
    throw new Error('useCurrency must be used within a CurrencyProvider.');
  }
  return context;
};
