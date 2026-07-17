import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';

export interface HeroSlide {
  id: string;
  eyebrow: string;
  title: string;
  subtitle: string;
  ctaText: string;
  ctaLink: string;
  // Gradient used as a placeholder background — replace with a real
  // image (e.g. backgroundImage: `url(${slide.imageUrl})`) once you
  // have hero photography.
  gradient: string;
}

const AUTOPLAY_INTERVAL = 5500;

export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const goTo = useCallback((index: number) => {
    setActiveIndex((index + slides.length) % slides.length);
  }, [slides.length]);

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const timer = setInterval(() => goTo(activeIndex + 1), AUTOPLAY_INTERVAL);
    return () => clearInterval(timer);
  }, [activeIndex, isPaused, goTo, slides.length]);

  if (slides.length === 0) return null;
  const slide = slides[activeIndex];

  return (
    <section
      className="relative overflow-hidden rounded-2xl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className={`relative flex h-[420px] items-center transition-colors duration-700 sm:h-[480px] lg:h-[560px] ${slide.gradient}`}
      >
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-stone-900/50 via-stone-900/10 to-transparent" />

        <div className="relative z-10 max-w-xl px-6 sm:px-10 lg:px-16">
          <p className="text-[12.5px] font-medium uppercase tracking-wider text-white/80">
            {slide.eyebrow}
          </p>
          <h1 className="mt-3 font-serif text-[32px] font-medium leading-[1.1] text-white sm:text-[42px] lg:text-[52px]">
            {slide.title}
          </h1>
          <p className="mt-4 max-w-sm text-[14.5px] leading-relaxed text-white/85 sm:text-[15.5px]">
            {slide.subtitle}
          </p>
          <Link
            to={slide.ctaLink}
            className="mt-7 inline-flex items-center gap-2 rounded-full bg-white px-6 py-3 text-[14px] font-medium text-stone-900 hover:bg-stone-100"
          >
            {slide.ctaText}
            <ArrowRight className="h-[15px] w-[15px]" strokeWidth={2} />
          </Link>
        </div>
      </div>

      {slides.length > 1 && (
        <>
          <button
            onClick={() => goTo(activeIndex - 1)}
            aria-label="Previous slide"
            className="absolute left-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-700 hover:bg-white sm:left-5"
          >
            <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>
          <button
            onClick={() => goTo(activeIndex + 1)}
            aria-label="Next slide"
            className="absolute right-3 top-1/2 z-10 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-stone-700 hover:bg-white sm:right-5"
          >
            <ChevronRight className="h-[18px] w-[18px]" strokeWidth={2} />
          </button>

          <div className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 gap-2">
            {slides.map((s, i) => (
              <button
                key={s.id}
                onClick={() => goTo(i)}
                aria-label={`Go to slide ${i + 1}`}
                className={`h-1.5 rounded-full transition-all ${
                  i === activeIndex ? 'w-6 bg-white' : 'w-1.5 bg-white/50 hover:bg-white/75'
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}