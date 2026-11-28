import { convertCurrency, isValidUsdRates } from './currencyUtils';

const usdRates = {
  USD: 1,
  EUR: 0.9,
  TND: 3.1,
};

test('converts between a house currency and the selected display currency', () => {
  expect(convertCurrency(90, 'EUR', 'USD', usdRates)).toBe(100);
  expect(convertCurrency(100, 'USD', 'TND', usdRates)).toBeCloseTo(310);
});

test('keeps the original amount when currencies match and reports missing conversion rates', () => {
  expect(convertCurrency(25, 'EUR', 'EUR', null)).toBe(25);
  expect(convertCurrency(25, 'EUR', 'USD', null)).toBeNull();
});

test('rejects incomplete or invalid exchange-rate data', () => {
  expect(isValidUsdRates(usdRates)).toBe(true);
  expect(isValidUsdRates({ USD: 1, EUR: 0 })).toBe(false);
});
