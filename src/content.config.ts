import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    titleCa: z.string(),
    titleEn: z.string(),
    seoTitle: z.string(),
    description: z.string(),
    descriptionCa: z.string(),
    descriptionEn: z.string(),
    category: z.enum(['Finanzas', 'Contabilidad', 'Autónomos', 'Laboral']),
    categoryCa: z.enum(['Finances', 'Comptabilitat', 'Autònoms', 'Laboral']),
    categoryEn: z.enum(['Finance', 'Accounting', 'Self-Employed', 'Payroll & HR']),
    categorySlug: z.enum(['finanzas', 'contabilidad', 'autonomos', 'laboral']),
    publishedAt: z.string(),
    updatedAt: z.string(),
    readingMinutes: z.number().int().positive(),
    image: z.string(),
    imageAlt: z.string(),
    imageAltCa: z.string(),
    imageAltEn: z.string(),
    wpExportSection: z.string(),
    summaryCa: z.array(z.string()),
    summaryEn: z.array(z.string()),
    keyTakeawaysEs: z.array(z.string()),
    keyTakeawaysCa: z.array(z.string()),
    keyTakeawaysEn: z.array(z.string()),
  }),
});

export const collections = { articles };
