export const tunisianRegions = [
  { value: 'Ariana', ar: 'أريانة' },
  { value: 'Béja', ar: 'باجة' },
  { value: 'Ben Arous', ar: 'بن عروس' },
  { value: 'Bizerte', ar: 'بنزرت' },
  { value: 'Gabès', ar: 'قابس' },
  { value: 'Gafsa', ar: 'قفصة' },
  { value: 'Jendouba', ar: 'جندوبة' },
  { value: 'Kairouan', ar: 'القيروان' },
  { value: 'Kasserine', ar: 'القصرين' },
  { value: 'Kébili', ar: 'قبلي' },
  { value: 'Kef', ar: 'الكاف' },
  { value: 'Mahdia', ar: 'المهدية' },
  { value: 'Manouba', ar: 'منوبة' },
  { value: 'Médenine', ar: 'مدنين' },
  { value: 'Monastir', ar: 'المنستير' },
  { value: 'Nabeul', ar: 'نابل' },
  { value: 'Sfax', ar: 'صفاقس' },
  { value: 'Sidi Bouzid', ar: 'سيدي بوزيد' },
  { value: 'Siliana', ar: 'سليانة' },
  { value: 'Sousse', ar: 'سوسة' },
  { value: 'Tataouine', ar: 'تطاوين' },
  { value: 'Tozeur', ar: 'توزر' },
  { value: 'Tunis', ar: 'تونس' },
  { value: 'Zaghouan', ar: 'زغوان' },
];

export const getTunisianRegionLabel = (location, lang) => {
  if (typeof location !== 'string') return '';
  const region = tunisianRegions.find(
    ({ value }) => value.toLocaleLowerCase() === location.trim().toLocaleLowerCase()
  );
  return lang === 'ar' && region ? region.ar : location;
};
