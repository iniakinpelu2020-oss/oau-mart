import { defineType, defineField } from 'sanity';

// Matches the vendor projection in js/cms.js (CATALOG_QUERY):
//   slug, name, handle, verified, location, pickupPoint, bio,
//   rating, reviews, followers, published
//
// The storefront uses the most recently updated vendor document.
export default defineType({
  name: 'vendor',
  title: 'Vendor',
  type: 'document',
  fields: [
    defineField({
      name: 'name',
      title: 'Store name',
      type: 'string',
      description: 'e.g. "Tomi Thrifts" — the headline on the storefront.',
      validation: (rule) => rule.required().max(60),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'name', maxLength: 96 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'handle',
      title: 'Handle',
      type: 'string',
      description: 'Without the @, e.g. "tomithrifts".',
      validation: (rule) => rule.regex(/^[a-z0-9._]*$/, { name: 'lowercase letters, numbers, dot or underscore' }),
    }),
    defineField({
      name: 'verified',
      title: 'Verified badge',
      type: 'boolean',
      description: 'Shows the purple verified tick next to the store name.',
      initialValue: true,
    }),
    defineField({
      name: 'location',
      title: 'Campus area',
      type: 'string',
      description: 'e.g. "Fajuyi Hall, OAU".',
    }),
    defineField({
      name: 'tagline',
      title: 'Tagline',
      type: 'string',
      description: 'Short line under the store name, e.g. "Campus essentials from trusted OAU sellers".',
    }),
    defineField({
      name: 'responseTime',
      title: 'Admin reply time',
      type: 'string',
      description: 'e.g. "Admin replies within the hour".',
    }),
    defineField({
      name: 'pickupPoint',
      title: 'Pickup point',
      type: 'string',
      description: 'Where buyers collect orders, e.g. "Fajuyi Hall front gate".',
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: 'bio',
      title: 'Bio',
      type: 'text',
      rows: 3,
      description: 'One or two sentences about the store.',
      validation: (rule) => rule.max(220),
    }),
    defineField({
      name: 'rating',
      title: 'Rating',
      type: 'number',
      description: 'Average out of 5, e.g. 4.8.',
      validation: (rule) => rule.min(0).max(5),
    }),
    defineField({
      name: 'reviews',
      title: 'Review count',
      type: 'number',
      validation: (rule) => rule.min(0).integer(),
    }),
    defineField({
      name: 'followers',
      title: 'Followers',
      type: 'number',
      validation: (rule) => rule.min(0).integer(),
    }),
    defineField({
      name: 'published',
      title: 'Visible in the storefront',
      type: 'boolean',
      description: 'Leave on. Turn off to hide this vendor profile.',
      initialValue: true,
    }),
  ],
  preview: {
    select: { title: 'name', subtitle: 'pickupPoint' },
  },
});
