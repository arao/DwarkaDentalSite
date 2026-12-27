import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const treatments = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/treatments' }),
  schema: z.object({
    name: z.string(),
    heading: z.string(),
    title: z.string().max(65),
    description: z.string().min(70).max(160),
    summary: z.string(),
    group: z.enum(['Children', 'Repair and relief', 'Straighten and brighten', 'Replace missing teeth']),
    order: z.number(),
    promoted: z.boolean().default(false),
    drawing: z.string().optional(),
    doctors: z.array(z.enum(['komal', 'jaiveer'])).min(1),
    related: z.array(z.string()).default([]),
    approved: z.boolean(),
  }),
});

export const collections = { treatments };
