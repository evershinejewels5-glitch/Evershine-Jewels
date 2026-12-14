import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { storefrontApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import ProductCard from '../products/ProductCard'
import { EmptyState, ErrorBanner, ProductGridSkeleton } from '../common/LoadingState'

const SORT_OPTIONS = [
  { value: 'latest', label: 'Pricing: All' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
]

export default function CollectionsSection({ initialCategories = [] }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState(initialCategories)
  const [products, setProducts] = useState([])
  const [meta, setMeta] = useState({ page: 1, page_size: 12, total: 0, total_pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const activeCategory = searchParams.get('category') || ''
  const activeSort = searchParams.get('sort') || 'latest'
  const urlSearch = searchParams.get('search') || ''
  const currentPage = Math.max(1, Number(searchParams.get('page') || 1))

  const [searchInput, setSearchInput] = useState(urlSearch)

  useEffect(() => {
    setSearchInput(urlSearch)
  }, [urlSearch])

  useEffect(() => {
    if (initialCategories.length > 0) {
      setCategories(initialCategories)
    }
  }, [initialCategories])

  useEffect(() => {
    storefrontApi
      .getCategories()
      .then((cats) => {
        if (Array.isArray(cats)) setCategories(cats)
      })
      .catch(() => {})
  }, [])

  const fetchProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const data = await storefrontApi.getProducts({
        search: urlSearch || undefined,
        category: activeCategory || undefined,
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
  }, [urlSearch, activeCategory, activeSort, currentPage])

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
    setSearchParams(next, { replace: true })
  }

  const handleSearchSubmit = (e) => {
    e.preventDefault()
    updateParams({ search: searchInput.trim() })
  }

  const clearAllFilters = () => {
    setSearchInput('')
    setSearchParams({}, { replace: true })
  }

  return (
    <section
      id="collections"
      className="scroll-mt-16 bg-white/70 border-y border-[#E5D2A5]/50 py-8 sm:py-14"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5D2A5]/70 pb-4 mb-5 sm:mb-7">
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#252525]">
            Collections
          </h2>
        </div>

        {/* Unified Search Bar with Category & Pricing Filters */}
        <form
          onSubmit={handleSearchSubmit}
          className="bg-white border border-[#E5D2A5] rounded-xl p-1.5 shadow-2xs mb-5 sm:mb-7 flex flex-col md:flex-row md:items-center gap-1.5"
        >
          <div className="relative flex-1 flex items-center min-w-0">
            <Search className="w-3.5 h-3.5 text-[#777777] absolute left-2.5 pointer-events-none" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search jewellery..."
              className="w-full min-h-[36px] pl-8 pr-20 py-1 bg-transparent text-sm text-[#252525] placeholder:text-[#777777] focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => {
                  setSearchInput('')
                  updateParams({ search: '' })
                }}
                aria-label="Clear search"
                className="absolute right-[64px] top-1/2 -translate-y-1/2 p-1 text-[#777777] hover:text-[#252525] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="submit"
              className="absolute right-0.5 top-1/2 -translate-y-1/2 min-h-[30px] px-3 text-[11px] font-medium bg-[#252525] text-white rounded-lg hover:bg-[#3a3a3a] transition-colors cursor-pointer"
            >
              Search
            </button>
          </div>

          <div className="grid grid-cols-2 md:flex items-center gap-1.5 md:border-l md:border-[#E5D2A5]/70 md:pl-1.5">
            <select
              aria-label="Filter by category"
              value={activeCategory}
              onChange={(e) => updateParams({ category: e.target.value })}
              className="min-h-[36px] px-2.5 py-1 bg-[#FCF9F3] md:bg-transparent border border-[#E5D2A5]/60 md:border-0 rounded-lg text-xs sm:text-sm text-[#252525] focus:outline-none cursor-pointer"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter or sort by price"
              value={activeSort}
              onChange={(e) => updateParams({ sort: e.target.value })}
              className="min-h-[36px] px-2.5 py-1 bg-[#FCF9F3] md:bg-transparent border border-[#E5D2A5]/60 md:border-0 md:border-l md:border-[#E5D2A5]/70 rounded-lg md:rounded-none text-xs sm:text-sm text-[#252525] focus:outline-none cursor-pointer"
            >
              {SORT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </form>

        {/* Product Grid */}
        {error ? (
          <ErrorBanner message={error} onRetry={fetchProducts} />
        ) : loading ? (
          <ProductGridSkeleton count={8} />
        ) : products.length === 0 ? (
          <EmptyState
            title="No matching jewellery found"
            description="Try adjusting your category filter or search query."
            action={
              <button
                type="button"
                onClick={clearAllFilters}
                className="min-h-[44px] px-6 py-2.5 bg-[#252525] text-white text-sm font-medium rounded-lg hover:bg-[#3a3a3a] transition-colors cursor-pointer"
              >
                Clear Search &amp; Filters
              </button>
            }
          />
        ) : (
          <>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>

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
    </section>
  )
}
