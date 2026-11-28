import { tunisianRegions } from './tunisianRegions';

test('lists all 24 Tunisian regions with Arabic labels', () => {
  expect(tunisianRegions).toHaveLength(24);
  expect(new Set(tunisianRegions.map(({ value }) => value)).size).toBe(24);
  tunisianRegions.forEach(({ value, ar }) => {
    expect(value).toBeTruthy();
    expect(ar).toBeTruthy();
  });
});
