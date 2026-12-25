import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({ baslik: z.string(), ozet: z.string(), tarih: z.coerce.date(), sira: z.number().default(0), medya: z.string().default(''), konu: z.string() }),
});
export const collections = { blog };
