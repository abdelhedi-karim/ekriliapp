import { getLogements } from './logements';

test('returns English text for every property while preserving listing data', () => {
  const frenchListings = getLogements('fr');
  const englishListings = getLogements('en');

  expect(englishListings).toHaveLength(frenchListings.length);
  expect(englishListings.map(({ id }) => id)).toEqual(frenchListings.map(({ id }) => id));
  expect(englishListings[0]).toMatchObject({
    title: 'Large house in Kerkennah',
    type: 'Daily rental',
    location: 'Kerkennah - Sfax',
    price: frenchListings[0].price,
  });
  expect(englishListings[0].description).toContain('public transport');
  expect(englishListings[0].equipments).toContain('Refrigerator');
});

test('keeps the existing French and Arabic listing text', () => {
  expect(getLogements('fr')[0].title).toBe('Grande Maison a kerkennah ');
  expect(getLogements('ar')[0].title).toBe('فيلا كبيرة في قرقنة');
});
