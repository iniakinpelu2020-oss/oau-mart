// OAU Mart storefront data.
//
// `store` is the fixed shop identity. `products` is only the offline fallback
// used when the CMS cannot be reached: published products live in the Sanity
// dataset and replace this list (see js/cms.js). The fallback mirrors the live
// catalogue so an outage never shows demo items that are not for sale.

export const store = {
  name: 'OAU Mart',
  tagline: 'Campus essentials from trusted OAU sellers',
  location: 'Obafemi Awolowo University, Ile-Ife',
  pickupPoint: 'The admin confirms your exact pickup spot on WhatsApp',
  responseTime: 'Admin replies within the hour',
};

export const products = [
  {
    id: 'body-wave',
    title: 'Body Wave',
    price: 4500,
    stock: 'in',
    stockCount: 50,
    image: 'https://cdn.sanity.io/images/l1refbnu/production/4e0448b0d762ab3bba12adb2a32b983cd89b84ce-756x1008.jpg',
    description:
      'Quality, lightweight Body Wave braiding extension by Nia Extensions. Available in retail and wholesale. Wholesale & color options available via WhatsApp.',
    details: [],
    options: [],
  },
  {
    id: 'bone-straight',
    title: 'Bone Straight',
    price: 5000,
    stock: 'in',
    stockCount: 50,
    image: 'https://cdn.sanity.io/images/l1refbnu/production/400b2c1896d9efde96a28416a1d956e4b512f0b2-756x1008.jpg',
    description:
      'Quality, lightweight Bone Straight braiding extension by Nia Extensions. Available in retail and wholesale. Wholesale & color options available via WhatsApp.',
    details: [],
    options: [],
  },
  {
    id: 'deep-wave',
    title: 'Deep Wave',
    price: 4500,
    stock: 'in',
    stockCount: 50,
    image: 'https://cdn.sanity.io/images/l1refbnu/production/b847f01fdaa3e5b668ecb0758d3f8ed8f2c3315a-756x1008.jpg',
    description:
      'Quality, lightweight Deep Wave braiding extension by Nia Extensions. Available in retail and wholesale. Wholesale & color options available via WhatsApp.',
    details: [],
    options: [],
  },
  {
    id: 'french-curls',
    title: 'French Curls',
    price: 4500,
    stock: 'in',
    stockCount: 50,
    image: 'https://cdn.sanity.io/images/l1refbnu/production/4786ebf5d0323e5159ed72229407dd6be9af828e-756x1008.jpg',
    description:
      'Quality, lightweight French Curls braiding extension by Nia Extensions. Available in retail and wholesale. Wholesale & color options available via WhatsApp.',
    details: [],
    options: [{ name: 'Colour', values: ['Blonde', 'Ginger/copper'], required: true }],
  },
];
