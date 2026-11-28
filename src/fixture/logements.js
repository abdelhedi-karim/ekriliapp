import logementsFr from './logements_fr.json';
import logementsAr from './logements_ar.json';
import logementsEn from './logements_en.json';

const logementsEnById = new Map(logementsEn.map(({ id, ...translations }) => [id, translations]));

export const getLogements = (lang = 'fr') => {
  if (lang === 'ar') return logementsAr;
  if (lang === 'en') {
    return logementsFr.map((logement) => ({
      ...logement,
      ...logementsEnById.get(logement.id),
    }));
  }
  return logementsFr;
};

export default getLogements;
