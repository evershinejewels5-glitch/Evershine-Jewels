import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  MessageCircle,
} from 'lucide-react'
import { useSettings } from '../../contexts/SettingsContext'
import { storefrontApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import {
  openWhatsAppEnquiry,
  sanitizeWhatsAppNumber,
} from '../../services/whatsappService'
import { formatINR } from '../../utils/formatters'
import ProductGallery from '../../components/products/ProductGallery'
import { ErrorBanner } from '../../components/common/LoadingState'

export default function ProductDetailsPage() {
  const { id } = useParams()
  const { settings } = useSettings()
  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [enquiryNotice, setEnquiryNotice] = useState('')

  useEffect(() => {
    let active = true
    setLoading(true)
    setError('')
    setEnquiryNotice('')
    storefrontApi
      .getProduct(id)
      .then((data) => {
        if (active) setProduct(data)
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Product not found or unavailable.'))
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [id])

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-pulse">
          <div className="lg:col-span-6 aspect-[4/5] bg-[#EFE9DC] rounded-xl" />
          <div className="lg:col-span-6 space-y-4 py-4">
            <div className="h-4 w-24 bg-[#EFE9DC] rounded" />
            <div className="h-10 w-3/4 bg-[#EFE9DC] rounded" />
            <div className="h-6 w-1/3 bg-[#EFE9DC] rounded" />
            <div className="h-28 w-full bg-[#EFE9DC] rounded" />
            <div className="h-12 w-full bg-[#EFE9DC] rounded" />
          </div>
        </div>
      </div>
    )
  }

  if (error || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <ErrorBanner message={error || 'This jewellery piece could not be found.'} />
        <div className="text-center mt-4">
          <Link
            to="/collections"
            className="inline-flex items-center gap-2 text-sm font-medium text-[#252525] hover:text-[#9A742E]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Collections
          </Link>
        </div>
      </div>
    )
  }

  const isAvailable = product.availability === 'available'
  const hasVisiblePrice =
    product.show_price && product.price !== null && product.price !== undefined
  const hasWhatsApp = Boolean(sanitizeWhatsAppNumber(settings?.whatsapp_number))

  const handleWhatsAppEnquiry = () => {
    setEnquiryNotice('')
    const result = openWhatsAppEnquiry(product, settings)
    if (!result.ok) {
      if (result.reason === 'missing_number') {
        setEnquiryNotice(
          'WhatsApp number is not configured yet. Please visit our Contact Us page or check Admin Settings.'
        )
      } else if (result.reason === 'unavailable') {
        setEnquiryNotice('This item is currently unavailable for direct product enquiry.')
      }
    }
  }

  const specifications = [
    { label: 'Category', value: product.category?.name || 'Gold Jewellery' },
    {
      label: 'Availability',
      value: isAvailable ? 'Available' : 'Currently Unavailable',
    },
    ...(hasVisiblePrice ? [{ label: 'Indicative Price', value: formatINR(product.price) }] : []),
  ]

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-12 pb-24 sm:pb-16">
      {/* Mobile Compact Back Navigation */}
      <div className="sm:hidden mb-3">
        <Link
          to="/collections"
          className="inline-flex items-center gap-1.5 min-h-[38px] text-xs font-medium text-[#555555] active:text-[#252525]"
        >
          <ArrowLeft className="w-4 h-4 text-[#9A742E]" />
          Back to Collections
        </Link>
      </div>

      {/* Desktop/Tablet Breadcrumb */}
      <nav className="hidden sm:flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#777777] mb-6">
        <Link to="/" className="hover:text-[#252525]">
          Home
        </Link>
        <span>/</span>
        <Link to="/collections" className="hover:text-[#252525]">
          Collections
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              to={`/collections?category=${encodeURIComponent(product.category.slug)}`}
              className="hover:text-[#252525]"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-[#252525] font-medium truncate">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        {/* Left: Swipeable Multi-Image Gallery */}
        <div className="lg:col-span-6">
          <ProductGallery images={product.images} productName={product.name} />
        </div>

        {/* Right: Product Info & Prominent WhatsApp Enquiry */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-2.5 py-1 text-xs font-medium tracking-wide bg-white border border-[#E5D2A5] text-[#252525] rounded">
                {product.category?.name}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded ${
                  isAvailable
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : 'bg-neutral-100 text-neutral-700 border border-neutral-300'
                }`}
              >
                {isAvailable ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" /> Available
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-3.5 h-3.5" /> Unavailable
                  </>
                )}
              </span>
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-semibold text-[#252525] leading-tight">
              {product.name}
            </h1>
          </div>

          {/* Price / Price on Enquiry */}
          <div className="py-4 border-y border-[#E5D2A5]/70 flex flex-wrap items-baseline justify-between gap-4">
            {hasVisiblePrice ? (
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#777777] mb-0.5">
                  Price
                </p>
                <p className="text-2xl sm:text-3xl font-semibold text-[#252525]">
                  {formatINR(product.price)}
                </p>
              </div>
            ) : (
              <div>
                <p className="text-xs uppercase tracking-[0.18em] text-[#777777] mb-0.5">
                  Pricing
                </p>
                <p className="text-lg sm:text-xl font-medium text-[#9A742E]">
                  Available on WhatsApp Enquiry
                </p>
              </div>
            )}
          </div>

          {/* Description */}
          {product.description && (
            <div className="space-y-2">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#777777]">
                Craftsmanship Notes
              </h2>
              <p className="text-sm sm:text-base text-[#4A4A4A] leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}

          {/* Prominent WhatsApp Enquiry CTA */}
          <div className="space-y-3 pt-1">
            {isAvailable ? (
              <button
                type="button"
                onClick={handleWhatsAppEnquiry}
                disabled={!hasWhatsApp}
                className="w-full min-h-[52px] inline-flex items-center justify-center gap-2.5 px-6 py-3.5 bg-[#252525] text-white text-sm sm:text-base font-medium rounded-xl hover:bg-[#3a3a3a] disabled:opacity-50 transition-colors cursor-pointer disabled:cursor-not-allowed"
              >
                <MessageCircle className="w-5 h-5 text-[#E5D2A5]" />
                Enquire on WhatsApp
              </button>
            ) : (
              <div className="space-y-2.5">
                <button
                  type="button"
                  disabled
                  className="w-full min-h-[52px] inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-neutral-200 text-neutral-600 text-sm sm:text-base font-medium rounded-xl cursor-not-allowed"
                >
                  Currently Unavailable
                </button>
                <p className="text-xs sm:text-sm text-[#777777] bg-white border border-[#E5D2A5]/70 rounded-lg p-3">
                  This piece is currently unavailable for purchase enquiry.{' '}
                  <Link to="/collections" className="text-[#9A742E] underline font-medium">
                    Explore available pieces
                  </Link>{' '}
                  or visit our{' '}
                  <Link to="/contact" className="text-[#9A742E] underline font-medium">
                    Contact page
                  </Link>{' '}
                  for custom-made requests.
                </p>
              </div>
            )}

            {enquiryNotice && (
              <p className="text-xs sm:text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                {enquiryNotice}
              </p>
            )}
          </div>

          {/* Product Specifications Table */}
          <div className="bg-white border border-[#E5D2A5]/70 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5D2A5]/50 bg-[#F8F5EF]/60">
              <h2 className="font-serif text-xl font-semibold text-[#252525]">
                Product Specifications
              </h2>
            </div>
            <dl className="divide-y divide-[#E5D2A5]/40">
              {specifications.map((spec) => (
                <div
                  key={spec.label}
                  className="px-5 py-3 flex items-center justify-between gap-4 text-sm"
                >
                  <dt className="text-[#777777]">{spec.label}</dt>
                  <dd className="font-medium text-[#252525] text-right">{spec.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </div>

      {/* Sticky Mobile Bottom WhatsApp Action Bar */}
      {isAvailable && hasWhatsApp && (
        <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5D2A5] shadow-[0_-6px_24px_rgba(37,37,37,0.1)] px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] text-[#777777] truncate">{product.name}</p>
            <p className="text-sm font-semibold text-[#252525] truncate">
              {hasVisiblePrice
                ? formatINR(product.price)
                : 'Price on Enquiry'}
            </p>
          </div>
          <button
            type="button"
            onClick={handleWhatsAppEnquiry}
            className="shrink-0 min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#252525] text-white text-xs font-medium rounded-xl active:bg-[#3a3a3a] cursor-pointer"
          >
            <MessageCircle className="w-4 h-4 text-[#E5D2A5]" />
            Enquire on WhatsApp
          </button>
        </div>
      )}
    </div>
  )
}
