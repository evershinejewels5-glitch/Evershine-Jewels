import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowUpRight, Play, X } from 'lucide-react'
import { isVideoMedia, optimizeImageUrl } from '../../utils/formatters'

export default function GalleryShowcase({ items = [] }) {
  const [activeItem, setActiveItem] = useState(null)

  useEffect(() => {
    if (!activeItem) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setActiveItem(null)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeItem])

  const shouldMarquee = items && items.length >= 5

  const loopItems = useMemo(() => {
    if (!items || items.length === 0) return []
    if (!shouldMarquee) return items
    return [...items, ...items]
  }, [items, shouldMarquee])

  if (!items || items.length === 0) return null

  const durationSeconds = Math.max(22, items.length * 5)

  const renderCard = (item, idx) => {
    const isVideo = item.media_type === 'video' || isVideoMedia(item.media_url)
    return (
      <button
        key={`${item.id}-${idx}`}
        type="button"
        onClick={() => setActiveItem(item)}
        className={`group relative ${
          shouldMarquee ? 'w-44 sm:w-64 lg:w-72 shrink-0' : 'w-full sm:w-64 lg:w-72'
        } aspect-[4/5] rounded-xl overflow-hidden border border-[#E5D2A5]/70 bg-[#F8F5EF] shadow-xs hover:border-[#C6A15B] transition-colors text-left cursor-pointer`}
      >
        {isVideo ? (
          <>
            <video
              src={optimizeImageUrl(item.media_url)}
              poster={
                item.thumbnail_url
                  ? optimizeImageUrl(item.thumbnail_url, 720)
                  : undefined
              }
              autoPlay
              loop
              muted
              playsInline
              preload="metadata"
              className="w-full h-full object-cover bg-black"
            />
            <span className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/65 text-white flex items-center justify-center pointer-events-none">
              <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
            </span>
          </>
        ) : (
          <img
            src={optimizeImageUrl(item.media_url, 720)}
            alt={item.title || 'EVERSHINE JEWELS gallery showcase'}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
          />
        )}

        {item.title && (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent px-3.5 py-3">
            <p className="text-xs sm:text-sm font-medium text-white line-clamp-1">
              {item.title}
            </p>
          </div>
        )}
      </button>
    )
  }

  return (
    <section className="py-8 sm:py-14 bg-white/75 border-t border-[#E5D2A5]/50 overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-5 sm:mb-8">
        <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#252525]">
          Our Jewellery Gallery
        </h2>
      </div>

      {shouldMarquee ? (
        <div className="gallery-marquee-wrapper relative w-full overflow-hidden">
          <div
            className="gallery-marquee-track gap-4 sm:gap-5 px-2"
            style={{ '--gallery-duration': `${durationSeconds}s` }}
          >
            {loopItems.map((item, idx) => renderCard(item, idx))}
          </div>
        </div>
      ) : (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-3 sm:gap-5">
            {loopItems.map((item, idx) => renderCard(item, idx))}
          </div>
        </div>
      )}

      {activeItem && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setActiveItem(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-3xl w-full bg-[#191919] border border-[#C6A15B]/40 rounded-2xl overflow-hidden shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setActiveItem(null)}
              aria-label="Close gallery preview"
              className="absolute top-3 right-3 z-10 w-9 h-9 rounded-full bg-black/70 text-white hover:bg-[#C6A15B] flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="max-h-[80vh] flex items-center justify-center bg-black">
              {activeItem.media_type === 'video' || isVideoMedia(activeItem.media_url) ? (
                <video
                  src={optimizeImageUrl(activeItem.media_url)}
                  controls
                  autoPlay
                  playsInline
                  className="max-h-[80vh] w-full object-contain"
                />
              ) : (
                <img
                  src={optimizeImageUrl(activeItem.media_url, 1400)}
                  alt={activeItem.title || 'EVERSHINE JEWELS gallery preview'}
                  className="max-h-[80vh] w-full object-contain"
                />
              )}
            </div>

            {(activeItem.title ||
              activeItem.description ||
              activeItem.gallery_category ||
              activeItem.linked_product_id) && (
              <div className="px-5 py-4 bg-[#252525] border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeItem.title && (
                      <p className="text-sm font-medium text-[#E5D2A5]">
                        {activeItem.title}
                      </p>
                    )}
                    {activeItem.gallery_category && (
                      <span className="px-2 py-0.5 text-[10px] uppercase tracking-wider rounded bg-white/10 text-white/80">
                        {activeItem.gallery_category}
                      </span>
                    )}
                  </div>
                  {activeItem.description && (
                    <p className="text-xs text-white/75 leading-relaxed">
                      {activeItem.description}
                    </p>
                  )}
                </div>

                {activeItem.linked_product_id && (
                  <Link
                    to={`/products/${activeItem.linked_product_id}`}
                    onClick={() => setActiveItem(null)}
                    className="min-h-[38px] px-4 py-1.5 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#C6A15B] hover:bg-[#b28d48] text-white text-xs font-medium shrink-0 transition-colors"
                  >
                    <span>
                      {activeItem.linked_product?.name
                        ? `View ${activeItem.linked_product.name}`
                        : 'View Product'}
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  )
}
