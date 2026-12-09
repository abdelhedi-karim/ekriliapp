import { mapHouseToListing } from './houseUtils';
import arabic from './i18n/ar.json';
import english from './i18n/en.json';
import french from './i18n/fr.json';

test('maps database houses and selects the amenity label for the active language', () => {
  const listing = mapHouseToListing({
    id: 12,
    description: 's2',
    localisation: '36.800000,10.100000',
    price: 250,
    currency: 'EUR',
    imgs: ['https://example.com/first.jpg', 'https://example.com/last.jpg'],
    options: [
      {
        key: 'wifi',
        ar: 'واي فاي',
        fr: 'Wi-Fi',
        en: 'Wi-Fi',
      },
    ],
  }, 'fr');

  expect(listing).toMatchObject({
    id: '12',
    title: 's2',
    description: 's2',
    location: '36.800000,10.100000',
    displayLocation: '36.800000,10.100000',
    price: 250,
    currency: 'EUR',
    cover: 'https://example.com/first.jpg',
    pictures: ['https://example.com/first.jpg', 'https://example.com/last.jpg'],
    tags: ['Wi-Fi'],
    equipments: ['Wi-Fi'],
  });
});

test('translates Tunisian region names for Arabic listings', () => {
  const listing = mapHouseToListing({
    description: 's2',
    localisation: 'Tunis',
    imgs: [],
    options: [],
  }, 'ar');

  expect(listing.location).toBe('Tunis');
  expect(listing.displayLocation).toBe('تونس');
});

test('translates house types for all supported listing languages', () => {
  const translate = (translations, key) => key.split('.').reduce((value, part) => value[part], translations);
  const house = {
    description: 's2',
    localisation: 'Tunis',
    imgs: [],
    options: [],
  };

  const arabicListing = mapHouseToListing(house, 'ar', (key) => translate(arabic, key));
  const englishListing = mapHouseToListing(house, 'en', (key) => translate(english, key));
  const frenchListing = mapHouseToListing(house, 'fr', (key) => translate(french, key));

  expect(arabicListing.title).toBe('غرفتين و صالة');
  expect(arabicListing.description).toBe('غرفتين و صالة');
  expect(englishListing.title).toBe('Two bedrooms and living room');
  expect(frenchListing.title).toBe('Deux chambres et un salon');
});
