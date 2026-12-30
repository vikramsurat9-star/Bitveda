import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, ExternalLink, Image as ImageIcon } from 'lucide-react';
import { getVisibleBannerSlides } from '../utils/bannerSlides';
import type { BannerSlide } from '../types/bitveda';

interface FrontBannerCarouselProps {
  slides: BannerSlide[];
}

const AUTO_SCROLL_INTERVAL_MS = 4500;

export function FrontBannerCarousel({ slides }: FrontBannerCarouselProps) {
  const visibleSlides = getVisibleBannerSlides(slides);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (activeIndex >= visibleSlides.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, visibleSlides.length]);

  const scrollToSlide = (index: number) => {
    const track = trackRef.current;
    if (!track || visibleSlides.length === 0) return;
    const bounded = ((index % visibleSlides.length) + visibleSlides.length) % visibleSlides.length;
    setActiveIndex(bounded);
    track.scrollTo({
      left: bounded * track.clientWidth,
      behavior: 'smooth',
    });
  };

  useEffect(() => {
    if (visibleSlides.length <= 1 || paused) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => {
        const next = (prev + 1) % visibleSlides.length;
        const track = trackRef.current;
        if (track) {
          track.scrollTo({
            left: next * track.clientWidth,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, AUTO_SCROLL_INTERVAL_MS);

    return () => window.clearInterval(timer);
  }, [paused, visibleSlides.length]);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const nextIndex = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIndex !== activeIndex && nextIndex >= 0 && nextIndex < visibleSlides.length) {
      setActiveIndex(nextIndex);
    }
  };

  if (visibleSlides.length === 0) return null;

  return (
    <section
      aria-label="Featured promotions"
      className="mx-auto max-w-6xl px-4 pt-4 sm:px-6 sm:pt-5 lg:px-8"
    >
      <div
        className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-100 shadow-sm"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
        onFocusCapture={() => setPaused(true)}
        onBlurCapture={() => setPaused(false)}
        onTouchStart={() => setPaused(true)}
        onTouchEnd={() => setPaused(false)}
      >
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {visibleSlides.map((slide) => {
            const failed = Boolean(failedIds[slide.id]);
            const content = (
              <div className="relative h-36 w-full shrink-0 snap-center overflow-hidden bg-slate-900 sm:h-44 md:h-52">
                {!failed ? (
                  <img
                    src={slide.imageUrl}
                    alt={slide.title || 'Bitveda featured banner'}
                    loading="lazy"
                    onError={() =>
                      setFailedIds((prev) => ({
                        ...prev,
                        [slide.id]: true,
                      }))
                    }
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center gap-2 bg-slate-100 text-xs font-medium text-slate-500">
                    <ImageIcon className="h-4 w-4" aria-hidden="true" />
                    <span>{slide.title || 'Banner image unavailable'}</span>
                  </div>
                )}

                {(slide.title || slide.linkUrl) && !failed && (
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 bg-gradient-to-t from-[#081024]/75 via-[#081024]/25 to-transparent px-4 pb-3.5 pt-10 sm:px-6 sm:pb-4">
                    {slide.title ? (
                      <p className="truncate font-display text-sm font-bold text-white drop-shadow-xs sm:text-base">
                        {slide.title}
                      </p>
                    ) : (
                      <span />
                    )}
                    {slide.linkUrl && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#0B1220] backdrop-blur-xs">
                        <span>View</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </span>
                    )}
                  </div>
                )}
              </div>
            );

            if (slide.linkUrl) {
              return (
                <a
                  key={slide.id}
                  href={slide.linkUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full shrink-0 snap-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0B52F5]"
                >
                  {content}
                </a>
              );
            }

            return (
              <div key={slide.id} className="w-full shrink-0 snap-center">
                {content}
              </div>
            );
          })}
        </div>

        {visibleSlides.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex - 1)}
              aria-label="Previous banner slide"
              className="absolute left-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#0B1220] shadow-md backdrop-blur-xs transition-opacity hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollToSlide(activeIndex + 1)}
              aria-label="Next banner slide"
              className="absolute right-3 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/85 text-[#0B1220] shadow-md backdrop-blur-xs transition-opacity hover:bg-white sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>

            <div className="absolute bottom-2.5 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#081024]/45 px-2 py-1 backdrop-blur-xs">
              {visibleSlides.map((slide, index) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => scrollToSlide(index)}
                  aria-label={`Go to banner slide ${index + 1}`}
                  aria-current={index === activeIndex ? 'true' : undefined}
                  className={`h-1.5 rounded-full transition-all ${
                    index === activeIndex ? 'w-5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/80'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
