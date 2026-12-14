import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Play } from 'lucide-react'
import { isVideoMedia, optimizeImageUrl } from '../../utils/formatters'

export default function ProductGallery({ images = [], productName = 'Gold Jewellery' }) {
  const sortedImages =
    images.length > 0
      ? [...images].sort((a, b) => {
          if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1
          return (a.display_order ?? 0) - (b.display_order ?? 0)
        })
      : [{ id: 'fallback', image_url: '/images/samples/necklace-1.svg' }]

  const [activeIndex, setActiveIndex] = useState(0)
  const touchStartX = useRef(null)
  const touchDeltaX = useRef(0)

  const currentIndex = Math.min(activeIndex, sortedImages.length - 1)
  const currentMedia = sortedImages[currentIndex]
  const currentIsVideo = isVideoMedia(currentMedia)

  const goPrev = () => {
    setActiveIndex((prev) => (prev === 0 ? sortedImages.length - 1 : prev - 1))
  }

  const goNext = () => {
    setActiveIndex((prev) => (prev === sortedImages.length - 1 ? 0 : prev + 1))
  }

  const handleTouchStart = (e) => {
    touchStartX.current = e.touches[0].clientX
    touchDeltaX.current = 0
  }

  const handleTouchMove = (e) => {
    if (touchStartX.current === null) return
    touchDeltaX.current = e.touches[0].clientX - touchStartX.current
  }

  const handleTouchEnd = () => {
    if (sortedImages.length > 1 && Math.abs(touchDeltaX.current) > 40) {
      if (touchDeltaX.current < 0) goNext()
      else goPrev()
    }
    touchStartX.current = null
    touchDeltaX.current = 0
  }

  return (
    <div className="space-y-3 sm:space-y-4">
      <div
        className="relative aspect-[4/5] w-full overflow-hidden rounded-xl bg-white border border-[#E5D2A5]/60 select-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {currentIsVideo ? (
          <video
            key={currentMedia.image_url}
            src={optimizeImageUrl(currentMedia.image_url)}
            controls
            playsInline
            preload="metadata"
            className="w-full h-full object-cover bg-black"
          />
        ) : (
          <img
            src={optimizeImageUrl(currentMedia.image_url, 1200)}
            alt={`${productName} - view ${currentIndex + 1}`}
            className="w-full h-full object-cover"
          />
        )}

        {sortedImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous product image"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 border border-[#E5D2A5] text-[#252525] flex items-center justify-center hover:bg-[#C6A15B] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next product image"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 border border-[#E5D2A5] text-[#252525] flex items-center justify-center hover:bg-[#C6A15B] hover:text-white transition-colors cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 bg-black/35 backdrop-blur-xs px-2.5 py-1 rounded-full">
              {sortedImages.map((img, idx) => (
                <button
                  key={img.id || idx}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Select image ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === currentIndex ? 'w-5 bg-[#E5D2A5]' : 'w-1.5 bg-white/60'
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {sortedImages.length > 1 && (
        <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
          {sortedImages.map((img, idx) => {
            const thumbIsVideo = isVideoMedia(img)
            return (
              <button
                key={img.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Select ${thumbIsVideo ? 'video' : 'image'} ${idx + 1}`}
                className={`relative w-16 h-20 sm:w-20 sm:h-24 shrink-0 rounded-lg overflow-hidden border-2 transition-colors cursor-pointer ${
                  idx === currentIndex
                    ? 'border-[#C6A15B]'
                    : 'border-[#E5D2A5]/40 opacity-75 hover:opacity-100'
                }`}
              >
                {thumbIsVideo ? (
                  <>
                    <video
                      src={optimizeImageUrl(img.image_url)}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover bg-black"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="w-7 h-7 rounded-full bg-white/90 text-[#252525] flex items-center justify-center">
                        <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                      </span>
                    </span>
                  </>
                ) : (
                  <img
                    src={optimizeImageUrl(img.image_url, 240)}
                    alt={`${productName} thumbnail ${idx + 1}`}
                    loading="lazy"
                    className="w-full h-full object-cover"
                  />
                )}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
