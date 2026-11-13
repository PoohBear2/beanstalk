/**
 * The one place for brand, addresses and anything the owner must fill in.
 * Empty strings mean "not set yet": the site then leaves the matching block out.
 */
export interface Reviewer {
  name: string;
  credentials: string;
  /** Public profile that proves the person and the credential. */
  url: string;
  /** ISO date of the last review. */
  reviewedOn: string;
}

export const config = {
  siteName: 'Beanstalk',
  /** TODO owner: the real domain, no trailing slash. */
  siteUrl: 'https://example.com',
  /** TODO owner: full App Store link. Empty = buttons read "Coming soon". */
  appStoreUrl: '',
  /** TODO owner: numeric App Store id, for the Smart App Banner. Empty = no banner. */
  appStoreId: '',
  /** TODO owner: full Google Play link. */
  playStoreUrl: '',
  /** TODO owner: contact address shown on the privacy and about pages. */
  contactEmail: 'jzhou3379@gmail.com',
  /** TODO owner: a real medical reviewer, or leave null. Nothing is shown while null. */
  reviewer: null as Reviewer | null,
  /** Date the content was last checked, shown on the methodology page. */
  contentChecked: '2026-11-12',
} as const;

export type Unit = 'cm' | 'ftin';
