import { defineType, defineField } from 'sanity';

// Matches the product projection in js/cms.js (CATALOG_QUERY):
//   slug, title, price, stock, stockCount, description, details,
//   options[]{ name, values, required }, image, gallery[], published
export default defineType({
  name: 'product',
  title: 'Product',
  type: 'document',
  fields: [
    defineField({
      name: 'title',
      title: 'Product name',
      type: 'string',
      description: 'Shown on the product card, e.g. "Ankara Print Tote Bag".',
      validation: (rule) => rule.required().max(90),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      description: 'Used in the product link (#/product/<slug>). Generate it from the title.',
      options: { source: 'title', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'price',
      title: 'Price (₦)',
      type: 'number',
      description: 'Whole naira amount, no commas or ₦ sign. 4800 displays as ₦4,800.',
      validation: (rule) => rule.required().min(0).integer(),
    }),
    defineField({
      name: 'stock',
      title: 'Stock status',
      type: 'string',
      description: 'Badge shown on the card and product page.',
      options: {
        list: [
          { title: 'In stock', value: 'in' },
          { title: 'Low stock', value: 'low' },
          { title: 'Sold out', value: 'out' },
        ],
        layout: 'radio',
      },
      initialValue: 'in',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'stockCount',
      title: 'Units left',
      type: 'number',
      description: 'How many you still have. 0 when sold out.',
      initialValue: 0,
      validation: (rule) => rule.min(0).integer(),
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
      rows: 5,
      description: 'A short paragraph buyers read on the product page.',
      validation: (rule) => rule.max(600),
    }),
    defineField({
      name: 'details',
      title: 'Details',
      type: 'array',
      description: 'Bullet points, e.g. "Cotton Ankara outer", "Fully lined".',
      of: [{ type: 'string' }],
      options: { layout: 'tags' },
    }),
    defineField({
      name: 'options',
      title: 'Buyer options',
      type: 'array',
      description:
        'Selectors the buyer must fill before checkout, e.g. Size (S, M, L) or Colour (Indigo, Amber).',
      of: [
        defineType({
          name: 'productOption',
          title: 'Option',
          type: 'object',
          fields: [
            defineField({
              name: 'name',
              title: 'Name',
              type: 'string',
              description: 'e.g. "Size" or "Colour".',
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: 'values',
              title: 'Choices',
              type: 'array',
              of: [{ type: 'string' }],
              options: { layout: 'tags' },
              validation: (rule) => rule.required().min(1),
            }),
            defineField({
              name: 'required',
              title: 'Required before checkout',
              type: 'boolean',
              initialValue: true,
            }),
          ],
          preview: {
            select: { title: 'name', values: 'values' },
            prepare: ({ title, values }) => ({
              title: title || 'Option',
              subtitle: (values || []).join(', '),
            }),
          },
        }),
      ],
    }),
    defineField({
      name: 'image',
      title: 'Main photo',
      type: 'image',
      description: 'Square photos look best. This is the card and gallery photo.',
      options: { hotspot: true },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'gallery',
      title: 'Extra photos',
      type: 'array',
      description: 'Optional. The main photo is used when this is empty.',
      of: [{ type: 'image', options: { hotspot: true } }],
    }),
    defineField({
      name: 'published',
      title: 'Visible in the storefront',
      type: 'boolean',
      description:
        'Leave on. Turn off to hide the product without deleting it — the app hides any product with this off.',
      initialValue: true,
    }),
  ],
  preview: {
    select: { title: 'title', price: 'price', stock: 'stock', media: 'image' },
    prepare: ({ title, price, stock, media }) => ({
      title: title || 'Untitled product',
      subtitle: [
        typeof price === 'number' ? `₦${price.toLocaleString('en-NG')}` : 'No price',
        stock === 'out' ? 'Sold out' : stock === 'low' ? 'Low stock' : 'In stock',
      ].join(' · '),
      media,
    }),
  },
});
