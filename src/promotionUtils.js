export const RAMADAN_PROMOTION = Object.freeze({
  startDate: '2027-02-08',
  endDate: '2027-03-09',
  discountPercent: 20,
});

const toUtcDate = (date) => {
  if (!date) return null;
  const [year, month, day] = String(date).slice(0, 10).split('-').map(Number);
  if (!year || !month || !day) return null;
  const result = new Date(Date.UTC(year, month - 1, day));
  return result.toISOString().slice(0, 10) === `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    ? result
    : null;
};

export const calculateDiscountedNightlyPrice = (nightlyPrice, discountPercent = RAMADAN_PROMOTION.discountPercent) => {
  const price = Number(nightlyPrice);
  const discount = Number(discountPercent);
  if (!Number.isFinite(price) || price < 0 || !Number.isFinite(discount) || discount < 0 || discount > 100) {
    return NaN;
  }
  return Number((price * (1 - discount / 100)).toFixed(2));
};

export const countPromotionNights = (
  checkIn,
  checkOut,
  startDate = RAMADAN_PROMOTION.startDate,
  endDate = RAMADAN_PROMOTION.endDate
) => {
  const inDate = toUtcDate(checkIn);
  const outDate = toUtcDate(checkOut);
  const promoStart = toUtcDate(startDate);
  const promoEnd = toUtcDate(endDate);
  if (!inDate || !outDate || !promoStart || !promoEnd || outDate <= inDate) return 0;

  const promoEndExclusive = new Date(promoEnd);
  promoEndExclusive.setUTCDate(promoEndExclusive.getUTCDate() + 1);
  let nights = 0;
  for (const night = new Date(inDate); night < outDate; night.setUTCDate(night.getUTCDate() + 1)) {
    if (night >= promoStart && night < promoEndExclusive) nights += 1;
  }
  return nights;
};

export const calculateStayPrice = (
  nightlyPrice,
  checkIn,
  checkOut,
  startDate = RAMADAN_PROMOTION.startDate,
  endDate = RAMADAN_PROMOTION.endDate,
  discountPercent = RAMADAN_PROMOTION.discountPercent
) => {
  const price = Number(nightlyPrice);
  const inDate = toUtcDate(checkIn);
  const outDate = toUtcDate(checkOut);
  if (!Number.isFinite(price) || price < 0 || !inDate || !outDate || outDate <= inDate) return NaN;

  const nightCount = (outDate - inDate) / (24 * 60 * 60 * 1000);
  const promotionNights = countPromotionNights(checkIn, checkOut, startDate, endDate);
  const discountedNight = calculateDiscountedNightlyPrice(price, discountPercent);
  if (!Number.isFinite(discountedNight)) return NaN;
  return Number((discountedNight * promotionNights + price * (nightCount - promotionNights)).toFixed(2));
};
