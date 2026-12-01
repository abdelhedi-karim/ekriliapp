import { getTunisianRegionLabel } from './tunisianRegions';

export const mapHouseToListing = (house, lang, t) => {
  const pictures = Array.isArray(house.imgs)
    ? house.imgs.filter((image) => typeof image === 'string')
    : [];
  const options = Array.isArray(house.options) ? house.options : [];
  const amenities = options
    .map((option) => {
      if (typeof option === 'string') return option;
      if (!option || typeof option !== 'object' || Array.isArray(option)) return '';
      return option[lang] || option.key || '';
    })
    .filter(Boolean);
  const description = typeof house.description === 'string' ? house.description : '';
  const translationKey = `houseTypes.${description}`;
  const translatedTitle = lang === 'ar' && typeof t === 'function' ? t(translationKey) : '';
  const title = translatedTitle && translatedTitle !== translationKey
    ? translatedTitle
    : description;
  const location = typeof house.localisation === 'string' ? house.localisation : '';

  return {
    ...house,
    id: String(house.id),
    title,
    description: title,
    location,
    displayLocation: getTunisianRegionLabel(location, lang),
    pictures,
    cover: pictures[0] || '',
    tags: amenities,
    equipments: amenities,
  };
};
