// OAU Mart storefront data.
//
// `store` is the fixed shop identity. `products` is only a fallback used when
// the CMS cannot be reached: published products live in the Sanity dataset and
// replace this list (see js/cms.js).

export const store = {
  name: 'OAU Mart',
  tagline: 'Campus essentials from trusted OAU sellers',
  location: 'Obafemi Awolowo University, Ile-Ife',
  pickupPoint: 'The admin confirms your exact pickup spot on WhatsApp',
  responseTime: 'Admin replies within the hour',
};

export const products = [
  {
    id: 'denim-jacket',
    title: 'Oversized Vintage Denim Jacket',
    price: 12500,
    stock: 'in',
    stockCount: 12,
    image: 'public/images/denim-jacket.jpg',
    description:
      'True vintage Levi-style jacket, light wash with a soft broken-in feel. Oversized cut that sits well over a hoodie for evening lectures.',
    details: ['100% cotton denim', 'Unisex oversized fit', 'One-of-one, hand-picked', 'Clean, ready to wear'],
    options: [{ name: 'Size', values: ['S', 'M', 'L', 'XL'], required: true }],
  },
  {
    id: 'ankara-tote',
    title: 'Ankara Print Tote Bag',
    price: 4800,
    stock: 'in',
    stockCount: 8,
    image: 'public/images/ankara-tote.jpg',
    description:
      'Room for a 15-inch laptop, two note pads and a water bottle. Reinforced handles and an inner zip pocket for your phone.',
    details: ['Cotton Ankara outer', 'Fully lined', 'Inner zip pocket', 'Fits a 15-inch laptop'],
    options: [{ name: 'Colour', values: ['Indigo', 'Amber', 'Olive'], required: true }],
  },
  {
    id: 'windbreaker',
    title: 'Retro Colorblock Windbreaker',
    price: 9000,
    stock: 'low',
    stockCount: 2,
    image: 'public/images/windbreaker.jpg',
    description:
      'Lightweight nylon shell for the cold part of second semester. Packs into its own pocket and dries fast after a Sub drizzle.',
    details: ['Water-resistant nylon', 'Packs into pocket', 'Zip side pockets', 'Elastic cuffs'],
    options: [{ name: 'Size', values: ['M', 'L', 'XL'], required: true }],
  },
  {
    id: 'silver-chain',
    title: 'Chunky Silver Chain',
    price: 3200,
    stock: 'in',
    stockCount: 15,
    image: 'public/images/silver-chain.jpg',
    description:
      'Stainless steel chain that does not fade or turn your neck green. Lobster clasp, wear it with the pendant or plain.',
    details: ['316L stainless steel', 'Does not tarnish', 'Lobster clasp', 'Unisex'],
    options: [{ name: 'Length', values: ['18 inches', '22 inches'], required: true }],
  },
  {
    id: 'bucket-hat',
    title: 'Washed Cotton Bucket Hat',
    price: 3500,
    stock: 'out',
    stockCount: 0,
    image: 'public/images/bucket-hat.jpg',
    description:
      'Soft washed cotton with a slightly floppy brim. The most requested item last semester — restocking from Lagos next week.',
    details: ['Washed cotton twill', 'Adjustable inner band', 'Unisex', 'Hand wash only'],
    options: [{ name: 'Colour', values: ['Black', 'Sand'], required: true }],
  },
  {
    id: 'trousers',
    title: 'Corduroy Wide-Leg Trousers',
    price: 8500,
    stock: 'in',
    stockCount: 5,
    image: 'public/images/trousers.jpg',
    description:
      'High-waist wide-leg trousers in soft ribbed corduroy. Tailored waistband, deep pockets, and a fall that survives a full day of lectures.',
    details: ['Ribbed corduroy', 'High waist', 'Deep side pockets', 'Machine wash cold'],
    options: [
      { name: 'Size', values: ['30', '32', '34'], required: true },
      { name: 'Colour', values: ['Cocoa', 'Cream'], required: true },
    ],
  },
];
