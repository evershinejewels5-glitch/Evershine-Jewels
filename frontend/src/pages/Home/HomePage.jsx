import { useEffect, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { useSettings } from '../../contexts/SettingsContext'
import { storefrontApi } from '../../services/jewelleryService'
import { optimizeImageUrl } from '../../utils/formatters'
import { scrollToSectionId } from '../../utils/sectionNavigation'
import CollectionsSection from '../../components/storefront/CollectionsSection'
import AboutSection from '../../components/storefront/AboutSection'
import ContactSection from '../../components/storefront/ContactSection'
import GalleryShowcase from '../../components/common/GalleryShowcase'
import { ErrorBanner } from '../../components/common/LoadingState'

export default function HomePage({ initialSection = '' }) {
  const { settings } = useSettings()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [galleryItems, setGalleryItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const featuredCategoryKey = JSON.stringify(settings?.featured_category_ids || [])

  const loadHomeData = async () => {
    setLoading(true)
    setError('')
    try {
      const [catData, galleryData] = await Promise.all([
        storefrontApi.getCategories(),
        storefrontApi.getGallery().catch(() => []),
      ])

      const selectedCategoryIds = Array.isArray(settings?.featured_category_ids)
        ? settings.featured_category_ids
        : []
      let resolvedCategories = catData || []
      if (selectedCategoryIds.length > 0) {
        const picked = selectedCategoryIds
          .map((cid) => resolvedCategories.find((cat) => cat.id === cid))
          .filter(Boolean)
        if (picked.length > 0) {
          resolvedCategories = picked
        }
      } else {
        resolvedCategories = resolvedCategories.filter(
          (cat) => cat.show_on_homepage !== false
        )
      }

      setCategories(resolvedCategories)
      setGalleryItems(Array.isArray(galleryData) ? galleryData : [])
    } catch {
      setError('Could not load collections right now. Please refresh to try again.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadHomeData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [featuredCategoryKey])

  // Smooth scroll when landing on /#section or /collections, /about, /contact
  useEffect(() => {
    const hashSection = location.hash ? location.hash.replace('#', '') : ''
    const targetSection = hashSection || initialSection
    if (!targetSection) return undefined
    const timer = window.setTimeout(() => {
      scrollToSectionId(targetSection, { smooth: true })
    }, 80)
    return () => window.clearTimeout(timer)
  }, [location.hash, initialSection])

  const handleSelectCategory = (slug) => {
    const next = new URLSearchParams(searchParams)
    if (slug) {
      next.set('category', slug)
    } else {
      next.delete('category')
    }
    next.delete('page')
    setSearchParams(next, { replace: true })
    scrollToSectionId('collections', { smooth: true })
  }

  const bannerImage = optimizeImageUrl(
    settings?.homepage_banner_image_url || '/images/samples/hero-banner.jpg',
    1600
  )
  const businessName = settings?.business_name || 'EVERSHINE JEWELS'

  return (
    <div>
      {/* Home / Hero Section */}
      <div id="home" className="scroll-mt-16">
        <section className="w-full bg-[#EFE9DC] border-b border-[#E5D2A5]/60 overflow-hidden">
          <button
            type="button"
            onClick={() => scrollToSectionId('collections', { smooth: true })}
            aria-label={`${businessName} — Explore Collections`}
            className="w-full block p-0 m-0 border-0 bg-transparent cursor-pointer focus:outline-none"
          >
            <img
              src={bannerImage}
              alt={businessName}
              className="w-full h-auto block object-cover object-center"
            />
          </button>
        </section>

        {error && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <ErrorBanner message={error} onRetry={loadHomeData} />
          </div>
        )}

        {/* Shop by Category */}
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-14">
          <div className="flex items-center justify-between gap-2 mb-4 sm:mb-8">
            <h2 className="font-serif text-xl sm:text-3xl lg:text-4xl font-semibold text-[#252525]">
              Shop by Category
            </h2>
            <button
              type="button"
              onClick={() => handleSelectCategory('')}
              className="inline-flex items-center gap-1 text-xs sm:text-sm font-medium text-[#252525] hover:text-[#9A742E] transition-colors cursor-pointer shrink-0"
            >
              <span className="sm:hidden">View All</span>
              <span className="hidden sm:inline">View All Collections</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          {loading ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-lg border border-[#E5D2A5]/40 overflow-hidden animate-pulse"
                >
                  <div className="aspect-square sm:aspect-[4/5] bg-[#EFE9DC]" />
                  <div className="p-2.5 sm:p-3 space-y-2">
                    <div className="h-4 w-20 bg-[#EFE9DC] rounded mx-auto" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-5">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => handleSelectCategory(cat.slug)}
                  className="group bg-white border border-[#E5D2A5]/50 rounded-lg overflow-hidden flex flex-col hover:border-[#C6A15B] transition-colors text-left cursor-pointer"
                >
                  <div className="aspect-square sm:aspect-[4/5] w-full overflow-hidden bg-[#F8F5EF]">
                    <img
                      src={optimizeImageUrl(
                        cat.image_url || '/images/samples/necklace-1.svg',
                        500
                      )}
                      alt={cat.name}
                      loading="lazy"
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.04]"
                    />
                  </div>
                  <div className="p-2.5 sm:p-3 text-center flex-1 flex flex-col justify-between gap-1 w-full">
                    <h3 className="font-serif text-base sm:text-xl font-semibold text-[#252525]">
                      {cat.name}
                    </h3>
                    <span className="inline-flex items-center justify-center gap-1 text-[11px] sm:text-xs font-medium tracking-wide uppercase text-[#9A742E] group-hover:text-[#252525] transition-colors">
                      Explore
                      <ArrowRight className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Collections Catalogue Tab Section */}
      <CollectionsSection initialCategories={categories} />

      {/* Moving Side-by-Side Gallery */}
      <GalleryShowcase items={galleryItems} />

      {/* About Us Tab Section */}
      <AboutSection />

      {/* Contact Us Tab Section */}
      <ContactSection />
    </div>
  )
}
