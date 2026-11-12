import { config } from '../config';

export interface Crumb { name: string; path: string }
export interface Qa { q: string; a: string }

export const abs = (path: string): string => new URL(path, config.siteUrl).href;

export function organizationLd(): Record<string, unknown> {
  return { '@context': 'https://schema.org', '@type': 'Organization', name: config.siteName, url: abs('/'), logo: abs('/favicon.svg') };
}

export function breadcrumbLd(crumbs: Crumb[]): Record<string, unknown> {
  const all = [{ name: 'Home', path: '/' }, ...crumbs];
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: all.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.path) })),
  };
}

/** A free web tool. No ratings or reviews: there are none. */
export function webAppLd(name: string, description: string, path: string): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name,
    description,
    url: abs(path),
    applicationCategory: 'HealthApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    publisher: { '@type': 'Organization', name: config.siteName, url: abs('/') },
  };
}

export function faqLd(qa: Qa[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: qa.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
  };
}

/** JSON for a script tag: "<" escaped so text can never close the tag. */
export const ldJson = (data: unknown): string => JSON.stringify(data).replace(/</g, '\\u003c');
