import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';
import { getDashboard } from '@/lib/data';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { data } = await getDashboard().catch(() => ({ data: null }));
  const updated = data?.generatedAt ? new Date(data.generatedAt) : new Date();
  return [
    { url: SITE.url, lastModified: updated, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE.url}/sources`, lastModified: updated, changeFrequency: 'monthly', priority: 0.3 },
    { url: `${SITE.url}/privacy`, lastModified: new Date('2026-12-25'), changeFrequency: 'yearly', priority: 0.1 },
  ];
}
