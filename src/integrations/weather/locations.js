// Approximate coordinates of the governorate capitals. Only the daily max temperature and rain
// are used, so a few kilometres do not matter. Keys are the codes the app can send in
// `governorate` or `city` (lower case, English).
export const CAIRO = { lat: 30.04, lng: 31.24 };

export const GOVERNORATES = {
  cairo: CAIRO,
  giza: { lat: 30.01, lng: 31.21 },
  alexandria: { lat: 31.2, lng: 29.92 },
  qalyubia: { lat: 30.46, lng: 31.18 },
  sharqia: { lat: 30.58, lng: 31.5 },
  dakahlia: { lat: 31.04, lng: 31.38 },
  gharbia: { lat: 30.79, lng: 31.0 },
  monufia: { lat: 30.55, lng: 31.01 },
  beheira: { lat: 31.03, lng: 30.47 },
  kafr_el_sheikh: { lat: 31.11, lng: 30.94 },
  damietta: { lat: 31.42, lng: 31.81 },
  port_said: { lat: 31.27, lng: 32.3 },
  ismailia: { lat: 30.6, lng: 32.27 },
  suez: { lat: 29.97, lng: 32.55 },
  north_sinai: { lat: 31.13, lng: 33.8 },
  south_sinai: { lat: 28.24, lng: 33.62 },
  faiyum: { lat: 29.31, lng: 30.84 },
  beni_suef: { lat: 29.07, lng: 31.1 },
  minya: { lat: 28.11, lng: 30.75 },
  asyut: { lat: 27.18, lng: 31.19 },
  sohag: { lat: 26.56, lng: 31.69 },
  qena: { lat: 26.16, lng: 32.72 },
  luxor: { lat: 25.69, lng: 32.64 },
  aswan: { lat: 24.09, lng: 32.9 },
  red_sea: { lat: 27.26, lng: 33.81 },
  new_valley: { lat: 25.45, lng: 30.55 },
  matrouh: { lat: 31.35, lng: 27.24 },
};

const slug = (value) =>
  String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');

// Order: exact coordinates, then city, then governorate, then Cairo.
export function resolveCoordinates({ lat, lng, city, governorate } = {}) {
  if (typeof lat === 'number' && typeof lng === 'number') return { lat, lng };
  return GOVERNORATES[slug(city)] ?? GOVERNORATES[slug(governorate)] ?? CAIRO;
}
