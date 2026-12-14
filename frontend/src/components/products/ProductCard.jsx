import { Link } from 'react-router-dom'
import { Video } from 'lucide-react'
import {
  formatINR,
  isVideoMedia,
  optimizeImageUrl,
  pickCardMedia,
} from '../../utils/formatters'

export default function ProductCard({ product }) {
  const cardMedia = pickCardMedia(product.images)
  const hasVideo = product.images?.some((m) => isVideoMedia(m))
  const cardIsVideo = isVideoMedia(cardMedia)
  const mediaSrc = cardMedia
    ? optimizeImageUrl(cardMedia.image_url, 640)
    : '/images/samples/necklace-1.svg'

  const isAvailable = product.availability === 'available'
  const hasVisiblePrice =
    product.show_price && product.price !== null && product.price !== undefined

  return (
    <article className="group bg-white border border-[#E5D2A5]/50 rounded-lg overflow-hidden flex flex-col transition-colors hover:border-[#C6A15B]">
      <Link
        to={`/products/${product.id}`}
        className="relative aspect-[4/5] w-full overflow-hidden bg-[#F8F5EF] block"
      >
        {cardIsVideo ? (
          <video
            src={mediaSrc}
            muted
            playsInline
            preload="metadata"
            className="w-full h-full object-cover bg-black"
          />
        ) : (
          <img
            src={mediaSrc}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        )}
        <div className="absolute top-2 left-2 right-2 flex items-center justify-between gap-1.5 pointer-events-none">
          <div className="flex items-center gap-1">
            {hasVideo && (
              <span
                className="px-1.5 py-0.5 text-[10px] font-medium bg-black/75 text-white rounded inline-flex items-center gap-1"
                title="Includes product video"
              >
                <Video className="w-3 h-3" />
              </span>
            )}
          </div>
          <span
            className={`px-2 py-0.5 text-[10px] sm:text-xs font-medium rounded ${
              isAvailable
                ? 'bg-[#252525]/85 text-white'
                : 'bg-neutral-200/95 text-neutral-700'
            }`}
          >
            {isAvailable ? 'Available' : 'Unavailable'}
          </span>
        </div>
      </Link>

      <div className="p-3 sm:p-4 flex-1 flex flex-col justify-between gap-2.5">
        <div className="space-y-1">
          <p className="text-[11px] sm:text-xs text-[#777777] truncate">
            {product.category?.name || 'Jewellery'}
          </p>

          <Link to={`/products/${product.id}`} className="block">
            <h3 className="font-serif text-base sm:text-xl font-semibold text-[#252525] leading-snug line-clamp-2 group-hover:text-[#9A742E] transition-colors">
              {product.name}
            </h3>
          </Link>

          <div className="pt-0.5">
            {hasVisiblePrice ? (
              <span className="text-sm sm:text-base font-semibold text-[#252525]">
                {formatINR(product.price)}
              </span>
            ) : (
              <span className="text-[11px] sm:text-xs text-[#9A742E] font-medium">
                Price on Enquiry
              </span>
            )}
          </div>
        </div>

        <Link
          to={`/products/${product.id}`}
          className="w-full min-h-[40px] inline-flex items-center justify-center px-3 py-2 text-xs sm:text-sm font-medium tracking-wide border border-[#C6A15B] text-[#252525] rounded hover:bg-[#C6A15B] hover:text-white transition-colors"
        >
          View Details
        </Link>
      </div>
    </article>
  )
}
