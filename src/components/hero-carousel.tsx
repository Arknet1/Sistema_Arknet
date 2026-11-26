'use client'

import { useCallback, useEffect, useState } from 'react'
import Image, { type StaticImageData } from 'next/image'
import Link from 'next/link'
import useEmblaCarousel from 'embla-carousel-react'
import Autoplay from 'embla-carousel-autoplay'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type HeroSlide = {
  id?: string
  imageUrl?: string | StaticImageData
  videoUrl?: string
  mediaType: 'image' | 'video'
  linkHref: string
  altText: string
  badge?: string
  title?: string
  subtitle?: string
  active: boolean
}

type HeroCarouselProps = {
  slides: HeroSlide[]
}

export default function HeroCarousel({ slides }: HeroCarouselProps) {
  const activeSlides = slides.filter((slide) => slide.active !== false)
  const [selectedIndex, setSelectedIndex] = useState(0)
  const [reducedMotion, setReducedMotion] = useState(false)
  const [emblaRef, emblaApi] = useEmblaCarousel({ loop: activeSlides.length > 1 }, [
    Autoplay({ delay: 5500, stopOnInteraction: true, stopOnMouseEnter: true }),
  ])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setReducedMotion(mediaQuery.matches)
    updatePreference()
    mediaQuery.addEventListener('change', updatePreference)
    return () => mediaQuery.removeEventListener('change', updatePreference)
  }, [])

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi])
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi])
  const stopAutoplay = useCallback(() => {
    emblaApi?.plugins().autoplay?.stop()
  }, [emblaApi])

  useEffect(() => {
    if (!emblaApi) return

    const autoplay = emblaApi.plugins().autoplay
    const updateSelectedIndex = () => setSelectedIndex(emblaApi.selectedScrollSnap())
    updateSelectedIndex()
    if (reducedMotion) autoplay?.stop()
    emblaApi.on('select', updateSelectedIndex)
    emblaApi.on('pointerDown', stopAutoplay)

    return () => {
      emblaApi.off('select', updateSelectedIndex)
      emblaApi.off('pointerDown', stopAutoplay)
    }
  }, [emblaApi, reducedMotion, stopAutoplay])

  if (activeSlides.length === 0) return null

  const goToSlide = (index: number) => {
    stopAutoplay()
    emblaApi?.scrollTo(index)
  }

  return (
    <section
      aria-label="Promoções e destaques da loja ARKNET"
      className="relative w-full overflow-hidden bg-background text-slate-900"
      onFocusCapture={stopAutoplay}
    >
      <div className="w-full overflow-hidden" ref={emblaRef}>
        <div className="flex touch-pan-y">
          {activeSlides.map((slide, index) => {
            const isCurrent = selectedIndex === index

            return (
              <div className="relative min-w-0 flex-[0_0_100%]" key={`${slide.linkHref}-${index}`}>
                <div className="relative flex flex-col md:grid md:grid-cols-[48%_52%] lg:grid-cols-[50%_50%] w-full bg-[#f5f7fa] overflow-hidden min-h-[460px] sm:min-h-[500px] md:min-h-[480px] lg:min-h-[540px] xl:min-h-[580px] landscape:max-md:min-h-[340px]">
                  {/* Gradiente e malha de fundo institucional */}
                  <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,rgba(245,247,250,1)_0%,rgba(255,255,255,0.96)_36%,rgba(194,215,255,0.65)_72%,rgba(255,255,255,0.35)_100%)]" />
                  <div className="pointer-events-none absolute inset-0 opacity-20 [background-image:linear-gradient(rgba(30,96,182,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(30,96,182,0.08)_1px,transparent_1px)] [background-size:42px_42px]" />
                  
                  {/* Bloco 1: Conteúdo Textual com Tipografia Fluida */}
                  <div className="relative z-[2] flex flex-col justify-center px-5 pt-7 pb-4 sm:px-8 sm:pt-9 sm:pb-6 md:py-10 md:pl-20 md:pr-6 lg:py-14 lg:pl-24 lg:pr-10 xl:pl-[max(4.5rem,calc((100vw-80rem)/2))]">
                    {/* Badge Destaque */}
                    {slide.badge && (
                      <span className="mb-2.5 sm:mb-3 w-fit border-l-4 border-secondary pl-2.5 sm:pl-3 text-[10px] sm:text-xs font-bold uppercase tracking-[0.2em] text-slate-600 animate-hero-badge">
                        {slide.badge}
                      </span>
                    )}

                    {/* Título com escala fluida clamp() */}
                    <h2
                      key={`title-${selectedIndex}`}
                      className={`max-w-xl font-black tracking-tight text-slate-900 ${
                        isCurrent ? 'animate-hero-title' : 'opacity-0'
                      }`}
                      style={{
                        fontSize: 'clamp(1.5rem, 4vw + 0.5rem, 3.5rem)',
                        lineHeight: 1.18,
                        overflowWrap: 'break-word',
                        wordBreak: 'break-word',
                      }}
                    >
                      {slide.title || 'Leve o essencial.'}
                    </h2>
                    
                    {/* Subtítulo com escala fluida clamp() */}
                    <p
                      key={`subtitle-${selectedIndex}`}
                      className={`mt-2.5 sm:mt-4 md:mt-5 max-w-xl font-medium text-slate-600 ${
                        isCurrent ? 'animate-hero-subtitle' : 'opacity-0'
                      }`}
                      style={{
                        fontSize: 'clamp(0.875rem, 1.8vw + 0.35rem, 1.25rem)',
                        lineHeight: 1.38,
                        overflowWrap: 'break-word',
                        wordBreak: 'break-word',
                      }}
                    >
                      {slide.subtitle || 'Viva o extraordinário.'}
                    </p>

                    {/* Botão de Ação CTA: 100% largura no mobile, auto a partir de sm */}
                    <div className="mt-4 sm:mt-6 flex flex-wrap gap-3">
                      <span className="inline-flex items-center justify-center w-full sm:w-auto bg-secondary px-5 py-2.5 text-xs font-bold uppercase tracking-wide text-white shadow-[0_10px_24px_rgba(227,6,19,0.2)] transition group-hover:bg-primary group-hover:text-white">
                        Ver produto
                      </span>
                    </div>
                  </div>

                  {/* Bloco 2: Mídia (Vídeo ou Imagem) - Empilhado em mobile, coluna direita com corte em desktop */}
                  <div className="relative z-[1] flex items-center justify-center w-full h-[220px] sm:h-[270px] md:h-full md:min-h-[380px] overflow-hidden bg-[linear-gradient(115deg,rgba(245,247,250,1)_0%,rgba(255,255,255,0.96)_36%,rgba(194,215,255,0.65)_72%,rgba(255,255,255,0.35)_100%)] shadow-[-18px_0_40px_rgba(0,0,0,0.08)] ring-1 ring-slate-200/80 md:[clip-path:polygon(12%_0,100%_0,100%_100%,0_100%)]">
                    {slide.mediaType === 'video' ? (
                      <video
                        className={`pointer-events-none h-full w-full max-h-full max-w-full object-contain bg-transparent p-3 sm:p-5 md:p-8 lg:p-12 transition duration-700 ${selectedIndex === index ? 'scale-100 opacity-100' : 'scale-95 opacity-70'}`}
                        src={slide.videoUrl || String(slide.imageUrl || '')}
                        autoPlay={!reducedMotion}
                        muted
                        loop
                        playsInline
                        aria-label={slide.altText}
                      />
                    ) : (
                      <Image
                        src={slide.imageUrl || '/uploads/metaverse-posa-fundos_23-2150145319-1788797270882.avif'}
                        alt={slide.altText}
                        fill
                        priority={index === 0}
                        loading={index === 0 ? 'eager' : 'lazy'}
                        sizes="(max-width: 768px) 100vw, 52vw"
                        className={`pointer-events-none object-contain bg-transparent p-3 sm:p-5 md:p-8 lg:p-12 transition duration-700 ${selectedIndex === index ? 'scale-100 opacity-100' : 'scale-95 opacity-70'}`}
                      />
                    )}
                  </div>

                  {/* Barra de progresso do slide ativo */}
                  {selectedIndex === index && !reducedMotion && (
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[3] h-1.5 bg-white/20">
                      <div className="hero-carousel-progress h-full bg-secondary" />
                    </div>
                  )}

                  {/* Link invisível cobrindo todo o slide */}
                  <Link href={slide.linkHref} className="group absolute inset-0 z-0" aria-label={slide.altText} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {activeSlides.length > 1 && (
        <>
          {/* Navegação Desktop (>= md): Setas laterais fora do texto */}
          <button
            type="button"
            onClick={() => {
              stopAutoplay()
              scrollPrev()
            }}
            aria-label="Banner anterior"
            className="hidden md:flex absolute md:left-3 lg:left-6 top-1/2 z-10 -translate-y-1/2 min-w-[44px] min-h-[44px] items-center justify-center rounded-sm border border-white/40 bg-slate-950/50 p-2.5 text-white backdrop-blur-sm transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          
          <button
            type="button"
            onClick={() => {
              stopAutoplay()
              scrollNext()
            }}
            aria-label="Próximo banner"
            className="hidden md:flex absolute md:right-3 lg:right-6 top-1/2 z-10 -translate-y-1/2 min-w-[44px] min-h-[44px] items-center justify-center rounded-sm border border-white/40 bg-slate-950/50 p-2.5 text-white backdrop-blur-sm transition hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
          
          {/* Indicadores (Dots) Desktop */}
          <div className="hidden md:flex absolute bottom-5 left-1/2 z-10 -translate-x-1/2 gap-1" role="tablist" aria-label="Selecionar banner">
            {activeSlides.map((slide, index) => (
              <button
                key={`dot-${slide.linkHref}-${index}`}
                type="button"
                role="tab"
                aria-label={`Ir para o banner ${index + 1}`}
                aria-selected={selectedIndex === index}
                onClick={() => goToSlide(index)}
                className="min-w-[44px] min-h-[44px] flex items-center justify-center p-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <span className={`block h-2.5 rounded-full transition-all ${selectedIndex === index ? 'w-8 bg-secondary' : 'w-2.5 bg-slate-400 hover:bg-slate-600'}`} />
              </button>
            ))}
          </div>

          {/* Barra de Controlo Mobile (< md): Setas e Indicadores na base sem tapar texto nem imagem */}
          <div className="flex md:hidden items-center justify-between px-4 py-2.5 bg-white/85 backdrop-blur-md border-t border-slate-200/80 relative z-10">
            <button
              type="button"
              onClick={() => {
                stopAutoplay()
                scrollPrev()
              }}
              aria-label="Banner anterior"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 shadow-sm transition active:scale-95 hover:bg-secondary hover:text-white hover:border-secondary focus-visible:outline-2 focus-visible:outline-secondary"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-1" role="tablist" aria-label="Selecionar banner">
              {activeSlides.map((slide, index) => (
                <button
                  key={`dot-mobile-${slide.linkHref}-${index}`}
                  type="button"
                  role="tab"
                  aria-label={`Ir para o banner ${index + 1}`}
                  aria-selected={selectedIndex === index}
                  onClick={() => goToSlide(index)}
                  className="min-w-[44px] min-h-[44px] flex items-center justify-center p-1 focus-visible:outline-2 focus-visible:outline-secondary"
                >
                  <span className={`block h-2 rounded-full transition-all ${selectedIndex === index ? 'w-6 bg-secondary' : 'w-2 bg-slate-400'}`} />
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                stopAutoplay()
                scrollNext()
              }}
              aria-label="Próximo banner"
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md border border-slate-300 bg-white text-slate-800 shadow-sm transition active:scale-95 hover:bg-secondary hover:text-white hover:border-secondary focus-visible:outline-2 focus-visible:outline-secondary"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </section>
  )
}
