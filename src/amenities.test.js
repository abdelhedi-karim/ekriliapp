import { amenities, amenityCategories } from './amenities';

test('provides exactly 100 unique trilingual amenities in 10 categories', () => {
  expect(amenityCategories).toHaveLength(10);
  expect(amenities).toHaveLength(100);
  expect(new Set(amenities.map(({ key }) => key)).size).toBe(100);
  amenities.forEach(({ key, ar, fr, en }) => {
    expect(key).toBeTruthy();
    expect(ar).toBeTruthy();
    expect(fr).toBeTruthy();
    expect(en).toBeTruthy();
  });
});
