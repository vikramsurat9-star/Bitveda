import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateBannerSlideId,
  getVisibleBannerSlides,
  sortBannerSlides,
  validateBannerSlide,
} from './bannerSlides';
import type { BannerSlide } from '../types/bitveda';

test('validateBannerSlide accepts valid HTTPS slide and rejects invalid URLs', () => {
  assert.deepEqual(
    validateBannerSlide({
      imageUrl: 'https://example.com/banner.jpg',
      title: 'Zero Fee Weekend',
      linkUrl: 'https://example.com/promo',
      order: 1,
    }),
    {}
  );

  const missing = validateBannerSlide({ imageUrl: '', title: '', linkUrl: '', order: 0 });
  assert.ok(missing.imageUrl);

  const httpOnly = validateBannerSlide({
    imageUrl: 'http://example.com/banner.jpg',
    title: 'Bad',
    linkUrl: 'javascript:alert(1)',
    order: 1000,
  });
  assert.ok(httpOnly.imageUrl);
  assert.ok(httpOnly.linkUrl);
  assert.ok(httpOnly.order);
});

test('sortBannerSlides sorts by order ascending then id', () => {
  const slides: BannerSlide[] = [
    { id: 'b', imageUrl: 'https://example.com/2.jpg', title: 'B', linkUrl: '', order: 2, enabled: true },
    { id: 'c', imageUrl: 'https://example.com/1b.jpg', title: 'C', linkUrl: '', order: 1, enabled: true },
    { id: 'a', imageUrl: 'https://example.com/1a.jpg', title: 'A', linkUrl: '', order: 1, enabled: true },
  ];
  assert.deepEqual(
    sortBannerSlides(slides).map((s) => s.id),
    ['a', 'c', 'b']
  );
});

test('getVisibleBannerSlides filters disabled and non-HTTPS slides', () => {
  const slides: BannerSlide[] = [
    { id: 's1', imageUrl: 'https://example.com/1.jpg', title: 'One', linkUrl: '', order: 2, enabled: true },
    { id: 's2', imageUrl: 'https://example.com/2.jpg', title: 'Hidden', linkUrl: '', order: 0, enabled: false },
    { id: 's3', imageUrl: 'http://insecure.example/3.jpg', title: 'Bad', linkUrl: '', order: 1, enabled: true },
    { id: 's4', imageUrl: 'https://example.com/4.jpg', title: 'First', linkUrl: '', order: 1, enabled: true },
  ];
  assert.deepEqual(
    getVisibleBannerSlides(slides).map((s) => s.id),
    ['s4', 's1']
  );
});

test('generateBannerSlideId produces Firestore-safe alphanumeric IDs', () => {
  const id = generateBannerSlideId(1700000000000, 42);
  assert.equal(id, 'slide-1700000000000-0042');
  assert.match(id, /^[a-zA-Z0-9_-]+$/);
});
