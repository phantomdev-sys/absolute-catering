/**
 * Stock imagery for mood and category slots (licences in docs/STOCK-LICENCES.md).
 * Never used on product tiles or product pages, where it would imply that's
 * the product being sold.
 */
export type Banner = { src: string; alt: string; width: number; height: number };

export const heroImage: Banner = {
  src: '/images/stock/hero-full-english.webp',
  alt: 'A full English breakfast with bacon, sausages, eggs, beans and tomatoes in a cast-iron pan',
  width: 2000,
  height: 1117,
};

export const aisleBanners: Record<string, Banner> = {
  fresh: {
    src: '/images/stock/fresh-full-english.webp',
    alt: 'Bacon, sausage, fried egg and beans on a plate',
    width: 1600,
    height: 1066,
  },
};

export const ownBrandBanner: Banner = {
  src: '/images/stock/sausage-rolls-board.webp',
  alt: 'Golden sausage rolls on a wooden board',
  width: 1600,
  height: 1068,
};

/**
 * Homepage "Shop by aisle" tiles (7 Dec 2026, Alex: aisles on images).
 * The shop's own photos where we have them (chilled counter, freezer aisle,
 * household aisle), the licensed Christmas photo for Seasonal, and for the
 * aisles without a store photo a row of three of the shop's own pack photos
 * from that aisle, until proper photos are chosen (register #80).
 */
/** `className` tunes one photo on its tile (focus point, brightness). */
export type AisleTile = { photo: Banner; className?: string } | { packs: string[] };
export const aisleTiles: Record<string, AisleTile> = {
  fresh: { photo: { src: '/images/store/chilled-counter.webp', alt: 'Cooked meats and kebabs in the chilled counter at the store', width: 1060, height: 1074 }, className: 'object-[50%_42%] brightness-115 saturate-125 contrast-105' },
  frozen: { photo: { src: '/images/store/freezer-aisle.webp', alt: 'The freezer aisle at the store', width: 1044, height: 766 } },
  household: { photo: { src: '/images/store/household-aisle.webp', alt: 'The household aisle at the store', width: 900, height: 1200 } },
  seasonal: {
    photo: {
      src: '/images/stock/hero-christmas-table.webp',
      alt: 'A Christmas dinner table with a roast turkey',
      width: 2000,
      height: 1568,
    },
  },
  'gluten-free': { packs: ['gluten-free-stone-baked-pizza-base-12in', 'gluten-free-fish-fingers-10', 'gluten-free-pork-sausages-8'] },
  'food-cupboard': { packs: ['kennys-garlic-mayo-1l', 'blenders-korean-bbq-sauce', 'country-range-one-cup-tea-bags-1100'] },
  drinks: { packs: ['monster-energy-original-12', 'lucozade-energy-original-cans-24', 'rockwell-sparkling-water-24'] },
};
