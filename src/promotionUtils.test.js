import {
  calculateDiscountedNightlyPrice,
  calculateStayPrice,
  countPromotionNights,
} from './promotionUtils';

test('calculates a 20 percent discounted nightly price', () => {
  expect(calculateDiscountedNightlyPrice(100)).toBe(80);
  expect(calculateDiscountedNightlyPrice(125.5)).toBe(100.4);
});

test('counts only nights within the Ramadan period', () => {
  expect(countPromotionNights('2027-02-07', '2027-02-10')).toBe(2);
  expect(countPromotionNights('2027-03-09', '2027-03-11')).toBe(1);
  expect(countPromotionNights('2027-04-01', '2027-04-04')).toBe(0);
});

test('calculates mixed regular and promotion nights', () => {
  expect(calculateStayPrice(100, '2027-02-07', '2027-02-10')).toBe(260);
});
