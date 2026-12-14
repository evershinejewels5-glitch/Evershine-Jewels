import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from 'lucide-react'
import { storefrontApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import ProductCard from '../../components/products/ProductCard'
import {
  EmptyState,
  ErrorBanner,
  ProductGridSkeleton,
} from '../../components/common/LoadingState'

const PURITIES = ['ALL', '18K', '22K', '24K']
const SORT_OPTIONS = [
  { value: 'latest', label: 'Latest Arrivals' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
]

export default function ShopPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ page: 1, page_size: 12, total: 0, total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false)

  const activeCategory = searchParams.get('category') || ''
  const activePurity = searchParams.get('purity') || 'ALL'
  const activeSort = searchParams.get('sort') || 'latest'
  const activeAvailability = searchParams.get('availability') || ''
  const urlSearch = searchParams.get('search') || ''
  const currentPage = Math.max(1, Number(searchParams.get('page') || 1))

  const [searchInput, setSearchInput] = useState(urlSearch)

  useEffect(() => {
    setSearchInput(urlSearch)
  }, [urlSearch])

  useEffect(() => {
    storefrontApi
      .getCategories()
      .then(setCategories)
      .catch(() => {})
  }, [])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await storefrontApi.getProducts({
        search: urlSearch || undefined,
        category: activeCategory || undefined,
        purity: activePurity !== 'ALL' ? activePurity : undefined,
        availability: activeAvailability || undefined,
        sort: activeSort,
        page: currentPage,
        page_size: 12,
      })
      setProducts(data.items || [])
      setMeta(data.meta || { page: 1, page_size: 12, total: 0, total_pages: 1 })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load jewellery collections.'))
    } finally {
      setLoading(false)
    }
  }, [urlSearch, activeCategory, activePurity, activeAvailability, activeSort, currentPage])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const updateParams = (updates, resetPage = true) => {
    const next = new URLSearchParams(searchParams)
    Object.entries(updates).forEach(([key, val]) => {
      if (val === '' || val === null || val === undefined || val === 'ALL') {
        next.delete(key)
      } else {
        next.set(key, String(val))
      }
    })
    if (resetPage) {
      next.delete('page')
    }
    setSearchParams(next)
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateParams({ search: searchInput.trim() })
  }

  const clearAllFilters = () => {
    setSearchInput('')
    setSearchParams({})
    setMobileFilterOpen(false)
  }

  const activeFilterCount =
    (activeCategory ? 1 : 0) +
    (activePurity !== 'ALL' ? 1 : 0) +
    (activeAvailability ? 1 : 0) +
    (urlSearch ? 1 : 0)

  const FilterControls = ({ isMobile = false }) => (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#777777] mb-3">
          Category
        </h3>
        <div className={isMobile ? 'flex flex-wrap gap-2' : 'space-y-1.5'}>
          <button
            type="button"
            onClick={() => updateParams({ category: '' })}
            className={`${
              isMobile
                ? 'px-3.5 py-2 rounded-full text-xs border'
                : 'w-full text-left px-3 py-2 rounded-lg text-sm'
            } transition-colors cursor-pointer ${
              !activeCategory
                ? 'bg-[#252525] text-white border-[#252525] font-medium'
                : 'bg-white text-[#252525] border-[#E5D2A5] hover:bg-[#F8F5EF]'
            }`}
          >
            All Collections
          </button>
          {categories.map((cat) => {
            const selected =
              activeCategory.toLowerCase() === cat.slug.toLowerCase() ||
              activeCategory === String(cat.id)
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParams({ category: cat.slug })}
                className={`${
                  isMobile
                    ? 'px-3.5 py-2 rounded-full text-xs border'
                    : 'w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between'
                } transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#252525] text-white border-[#252525] font-medium'
                    : 'bg-white text-[#252525] border-[#E5D2A5] hover:bg-[#F8F5EF]'
                }`}
              >
                <span>{cat.name}</span>
                {!isMobile && (
                  <span className={`text-xs ${selected ? 'text-[#E5D2A5]' : 'text-[#777777]'}`}>
                    {cat.product_count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>

      {/* Gold Purity */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#777777] mb-3">
          Gold Purity
        </h3>
        <div className="grid grid-cols-4 gap-2">
          {PURITIES.map((purity) => {
            const selected = activePurity.toUpperCase() === purity
            return (
              <button
                key={purity}
                type="button"
                onClick={() => updateParams({ purity })}
                className={`min-h-[40px] px-2 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#C6A15B] text-white border-[#C6A15B]'
                    : 'bg-white text-[#252525] border-[#E5D2A5] hover:bg-[#F8F5EF]'
                }`}
              >
                {purity === 'ALL' ? 'All' : purity}
              </button>
            )
          })}
        </div>
      </div>

      {/* Availability */}
      <div>
        <h3 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#777777] mb-3">
          Availability
        </h3>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: '', label: 'All Pieces' },
            { value: 'available', label: 'Available Now' },
          ].map((opt) => {
            const selected = activeAvailability === opt.value
            return (
              <button
                key={opt.label}
                type="button"
                onClick={() => updateParams({ availability: opt.value })}
                className={`min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-[#252525] text-white border-[#252525]'
                    : 'bg-white text-[#252525] border-[#E5D2A5] hover:bg-[#F8F5EF]'
                }`}
              >
                {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      {activeFilterCount > 0 && (
        <button
          type="button"
          onClick={clearAllFilters}
          className="w-full min-h-[42px] px-4 py-2 text-xs font-medium uppercase tracking-wider text-[#9A742E] border border-[#E5D2A5] rounded-lg bg-[#F8F5EF] hover:bg-[#EFE7D6] transition-colors cursor-pointer"
        >
          Reset All Filters
        </button>
      )}
    </div>
  )

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      {/* Page Heading */}
      <div className="border-b border-[#E5D2A5]/70 pb-6 mb-6 sm:mb-8">
        <p className="text-xs tracking-[0.24em] uppercase text-[#9A742E] mb-1.5">
          EVERSHINE JEWELS Catalogue
        </p>
        <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#252525]">
          Collections
        </h1>
      </div>

      {/* Search & Controls Bar */}
      <div className="flex flex-col md:flex-row gap-3 mb-4 sm:mb-6">
        <form onSubmit={handleSearchSubmit} className="relative flex-1">
          <Search className="w-4 h-4 text-[#777777] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name or code..."
            className="w-full min-h-[48px] pl-10 pr-28 py-2.5 bg-white border border-[#E5D2A5] rounded-xl sm:rounded-lg text-base sm:text-sm text-[#252525] placeholder:text-[#777777] focus:outline-none focus:border-[#C6A15B]"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => {
                setSearchInput('')
                updateParams({ search: '' })
              }}
              aria-label="Clear search"
              className="absolute right-20 top-1/2 -translate-y-1/2 p-2 text-[#777777] hover:text-[#252525] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <button
            type="submit"
            className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] px-3.5 text-xs font-medium bg-[#252525] text-white rounded-lg sm:rounded-md hover:bg-[#3a3a3a] transition-colors cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="flex items-center gap-2.5">
          {/* Mobile Filter Trigger */}
          <button
            type="button"
            onClick={() => setMobileFilterOpen(true)}
            className="lg:hidden flex-1 sm:flex-none min-h-[48px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-[#E5D2A5] rounded-xl text-sm font-medium text-[#252525] hover:border-[#C6A15B] cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-[#C6A15B]" />
            Filters
            {activeFilterCount > 0 && (
              <span className="px-1.5 py-0.5 text-[11px] bg-[#C6A15B] text-white rounded-full">
                {activeFilterCount}
              </span>
            )}
          </button>

          {/* Sort Select */}
          <select
            aria-label="Sort products"
            value={activeSort}
            onChange={(e) => updateParams({ sort: e.target.value })}
            className="flex-1 sm:flex-none min-h-[48px] px-3.5 py-2.5 bg-white border border-[#E5D2A5] rounded-xl sm:rounded-lg text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C6A15B] cursor-pointer"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mobile 1-Tap Horizontal Category Pills */}
      {categories.length > 0 && (
        <div className="lg:hidden -mx-4 px-4 pb-4 overflow-x-auto">
          <div className="flex items-center gap-2 w-max">
            <button
              type="button"
              onClick={() => updateParams({ category: '' })}
              className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer ${
                !activeCategory
                  ? 'bg-[#252525] text-white border-[#252525]'
                  : 'bg-white text-[#252525] border-[#E5D2A5]'
              }`}
            >
              All
            </button>
            {categories.map((cat) => {
              const selected =
                activeCategory.toLowerCase() === cat.slug.toLowerCase() ||
                activeCategory === String(cat.id)
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => updateParams({ category: cat.slug })}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap transition-colors cursor-pointer ${
                    selected
                      ? 'bg-[#252525] text-white border-[#252525]'
                      : 'bg-white text-[#252525] border-[#E5D2A5]'
                  }`}
                >
                  {cat.name}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Main Content Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <div className="bg-white border border-[#E5D2A5]/60 rounded-xl p-5 sticky top-24">
            <FilterControls />
          </div>
        </aside>

        {/* Product Listing */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between gap-3 mb-4 text-xs sm:text-sm text-[#777777]">
            <span>
              {loading
                ? 'Loading jewellery...'
                : `Showing ${products.length} of ${meta.total} design${
                    meta.total === 1 ? '' : 's'
                  }`}
            </span>
            {activeCategory && (
              <span className="px-2.5 py-1 bg-white border border-[#E5D2A5] rounded-full text-xs text-[#252525]">
                Category: {categories.find((c) => c.slug === activeCategory)?.name || activeCategory}
              </span>
            )}
          </div>

          {error ? (
            <ErrorBanner message={error} onRetry={fetchProducts} />
          ) : loading ? (
            <ProductGridSkeleton count={6} />
          ) : products.length === 0 ? (
            <EmptyState
              title="No matching jewellery found"
              description="Try adjusting your category, purity filter, or product search query."
              action={
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className="min-h-[44px] px-6 py-2.5 bg-[#252525] text-white text-sm font-medium rounded-lg hover:bg-[#3a3a3a] transition-colors cursor-pointer"
                >
                  Clear All Filters
                </button>
              }
            />
          ) : (
            <>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 sm:gap-5">
                {products.map((product) => (
                  <ProductCard key={product.id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {meta.total_pages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => updateParams({ page: currentPage - 1 }, false)}
                    className="min-h-[42px] min-w-[42px] px-3 inline-flex items-center justify-center gap-1 bg-white border border-[#E5D2A5] rounded-lg text-sm text-[#252525] disabled:opacity-40 hover:border-[#C6A15B] cursor-pointer disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span className="hidden sm:inline">Previous</span>
                  </button>

                  <span className="px-4 py-2 text-sm text-[#777777]">
                    Page <strong className="text-[#252525]">{currentPage}</strong> of{' '}
                    {meta.total_pages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage >= meta.total_pages}
                    onClick={() => updateParams({ page: currentPage + 1 }, false)}
                    className="min-h-[42px] min-w-[42px] px-3 inline-flex items-center justify-center gap-1 bg-white border border-[#E5D2A5] rounded-lg text-sm text-[#252525] disabled:opacity-40 hover:border-[#C6A15B] cursor-pointer disabled:cursor-not-allowed"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Mobile Bottom-Sheet Filter Drawer */}
      {mobileFilterOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileFilterOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-x-0 bottom-0 max-h-[85vh] bg-[#F8F5EF] rounded-t-2xl shadow-2xl flex flex-col">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E5D2A5] bg-white rounded-t-2xl">
              <h2 className="font-serif text-xl font-semibold text-[#252525]">
                Filter Collections
              </h2>
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="p-2 text-[#777777] hover:text-[#252525] rounded-lg cursor-pointer"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">
              <FilterControls isMobile />
            </div>
            <div className="p-4 border-t border-[#E5D2A5] bg-white">
              <button
                type="button"
                onClick={() => setMobileFilterOpen(false)}
                className="w-full min-h-[46px] bg-[#252525] text-white text-sm font-medium rounded-lg hover:bg-[#3a3a3a] transition-colors cursor-pointer"
              >
                Show {meta.total} Design{meta.total === 1 ? '' : 's'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
