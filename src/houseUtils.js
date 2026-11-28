import { getTunisianRegionLabel } from './tunisianRegions';

export const mapHouseToListing = (house, lang) => {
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
  const title = typeof house.description === 'string' ? house.description : '';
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
