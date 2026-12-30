import type { BannerSlide } from '../types/bitveda';

export interface BannerSlideInput {
  imageUrl: string;
  title: string;
  linkUrl: string;
  order: number;
}

export type BannerSlideErrors = Partial<Record<keyof BannerSlideInput, string>>;

const HTTPS_PATTERN = /^https:\/\/.+/i;

export function isValidHttpsUrl(url: string): boolean {
  return HTTPS_PATTERN.test(url.trim());
}

export function validateBannerSlide(input: BannerSlideInput): BannerSlideErrors {
  const errors: BannerSlideErrors = {};
  const imageUrl = input.imageUrl.trim();
  const title = input.title.trim();
  const linkUrl = input.linkUrl.trim();

  if (!imageUrl) {
    errors.imageUrl = 'Enter a banner image URL starting with https://';
  } else if (imageUrl.length > 500) {
    errors.imageUrl = 'Image URL must be 500 characters or fewer.';
  } else if (!isValidHttpsUrl(imageUrl)) {
    errors.imageUrl = 'Image URL must start with https://';
  }

  if (title.length > 80) {
    errors.title = 'Title must be 80 characters or fewer.';
  }

  if (linkUrl) {
    if (linkUrl.length > 300) {
      errors.linkUrl = 'Link URL must be 300 characters or fewer.';
    } else if (!isValidHttpsUrl(linkUrl)) {
      errors.linkUrl = 'Link URL must start with https://';
    }
  }

  if (!Number.isFinite(input.order) || input.order < 0 || input.order > 999) {
    errors.order = 'Order must be a number between 0 and 999.';
  }

  return errors;
}

export function sortBannerSlides(slides: BannerSlide[]): BannerSlide[] {
  return [...slides].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return a.id.localeCompare(b.id);
  });
}

export function getVisibleBannerSlides(slides: BannerSlide[]): BannerSlide[] {
  return sortBannerSlides(slides).filter(
    (slide) => slide.enabled && isValidHttpsUrl(slide.imageUrl)
  );
}

export function generateBannerSlideId(
  now: number = Date.now(),
  seed: number = Math.floor(Math.random() * 10000)
): string {
  const safeSeed = String(Math.abs(Math.floor(seed)) % 10000).padStart(4, '0');
  return `slide-${now}-${safeSeed}`;
}
