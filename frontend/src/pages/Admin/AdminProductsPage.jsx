import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Eye,
  List,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import {
  formatINR,
  isVideoMedia,
  optimizeImageUrl,
  pickCardMedia,
} from '../../utils/formatters'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import ProductGallery from '../../components/products/ProductGallery'
import { ErrorBanner } from '../../components/common/LoadingState'

const PAGE_SIZE = 10

const FALLBACK_PRODUCT_IMAGES = [
  '/images/samples/necklace-1.svg',
  '/images/samples/bangles-1.jpg',
  '/images/samples/earrings-1.jpg',
  '/images/samples/ring-1.svg',
  '/images/samples/chain-1.svg',
  '/images/samples/pendant-1.svg',
]

function getFallbackProductImage(product, idx = 0) {
  const slot = (product?.id || idx) % FALLBACK_PRODUCT_IMAGES.length
  return FALLBACK_PRODUCT_IMAGES[slot]
}

function generateDuplicateCode(baseCode) {
  const cleaned = String(baseCode || 'EJ')
    .replace(/-COPY.*$/i, '')
    .slice(0, 48)
  const suffix = Math.random().toString(36).slice(2, 6).toUpperCase()
  return `${cleaned}-COPY-${suffix}`
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState([])
  const [categories, setCategories] = useState([])
  const [meta, setMeta] = useState({ page: 1, page_size: PAGE_SIZE, total: 0, total_pages: 1 })

  // Filters state
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)

  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  // View details modal
  const [viewTarget, setViewTarget] = useState(null)

  // Duplicate / Delete state
  const [duplicatingId, setDuplicatingId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadCategories = useCallback(async () => {
    try {
      const cats = await adminApi.getAdminCategories()
      setCategories(Array.isArray(cats) ? cats : [])
    } catch {
      // Non-blocking fallback; main list error handles connectivity issues
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const loadProducts = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const params = {
        search: search.trim() || undefined,
        category_id: categoryId || undefined,
        sort: 'latest',
        page,
        page_size: PAGE_SIZE,
      }
      if (statusFilter === 'available' || statusFilter === 'unavailable') {
        params.availability = statusFilter
      } else if (statusFilter === 'draft') {
        params.is_published = false
      } else if (statusFilter === 'published') {
        params.is_published = true
      }

      const data = await adminApi.getAdminProducts(params)
      setProducts(data.items || [])
      setMeta(
        data.meta || {
          page,
          page_size: PAGE_SIZE,
          total: 0,
          total_pages: 1,
        }
      )
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load products.'))
    } finally {
      setLoading(false)
    }
  }, [search, categoryId, statusFilter, page])

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  const handleDuplicate = async (product) => {
    setError('')
    setDuplicatingId(product.id)
    try {
      const fullProduct = await adminApi.getAdminProduct(product.id)
      const payload = {
        product_code: generateDuplicateCode(fullProduct.product_code),
        name: `${fullProduct.name} (Copy)`.slice(0, 200),
        description: fullProduct.description || null,
        category_id: fullProduct.category_id,
        gold_purity: fullProduct.gold_purity,
        weight: Number(fullProduct.weight),
        price: fullProduct.price !== null && fullProduct.price !== undefined
          ? Number(fullProduct.price)
          : null,
        show_price: Boolean(fullProduct.show_price),
        availability: fullProduct.availability || 'available',
        is_featured: false,
        is_new_arrival: Boolean(fullProduct.is_new_arrival),
        is_published: true,
        images: (fullProduct.images || []).map((img, idx) => ({
          image_url: img.image_url,
          public_id: null,
          media_type: img.media_type || (isVideoMedia(img) ? 'video' : 'image'),
          is_primary: Boolean(img.is_primary),
          display_order: idx,
        })),
      }
      await adminApi.createProduct(payload)
      setNotice(`Duplicated "${fullProduct.name}".`)
      setPage(1)
      await loadProducts()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to duplicate product.'))
    } finally {
      setDuplicatingId(null)
    }
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    setError('')
    try {
      await adminApi.deleteProduct(deleteTarget.id)
      const deletedName = deleteTarget.name
      setDeleteTarget(null)
      setNotice(`Product "${deletedName}" deleted.`)
      await loadProducts()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete product.'))
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const rangeStart = meta.total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1
  const rangeEnd = Math.min(page * PAGE_SIZE, meta.total)

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#252525] leading-tight">
              Products
            </h1>
            <p className="text-xs sm:text-sm text-[#77716A] mt-0.5">
            </p>
          </div>
        </div>

        {/* Right Action: Add Product */}
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            to="/admin/products/new"
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] hover:opacity-95 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-opacity"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Product</span>
          </Link>
        </div>
      </div>

      {/* Feedback Banner */}
      {notice && (
        <div
          role="status"
          className="px-4 py-3 rounded-xl bg-[#FAF5EB] border border-[#E8DDC8] text-xs sm:text-sm text-[#4A433B] flex items-center justify-between gap-3"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            aria-label="Dismiss message"
            className="text-[#77716A] hover:text-[#252525] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {error && <ErrorBanner message={error} onRetry={loadProducts} />}

      {/* Search & Filters Toolbar */}
      <div className="space-y-3">
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-[#9A742E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setPage(1)
                setSearch(e.target.value)
              }}
              placeholder="Search products..."
              className="w-full min-h-[42px] pl-10 pr-4 py-2 bg-white border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] placeholder:text-[#9D9386] focus:outline-none focus:border-[#C49A4A]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={categoryId}
              onChange={(e) => {
                setPage(1)
                setCategoryId(e.target.value)
              }}
              aria-label="Filter by category"
              className="min-h-[42px] px-3 py-2 bg-white border border-[#E8DDC8] rounded-xl text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A]"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setPage(1)
                setStatusFilter(e.target.value)
              }}
              aria-label="Filter by status"
              className="min-h-[42px] px-3 py-2 bg-white border border-[#E8DDC8] rounded-xl text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A]"
            >
              <option value="">All Status</option>
              <option value="available">Available</option>
              <option value="unavailable">Unavailable</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
            </select>
          </div>
        </div>
      </div>

      {/* Product Grid */}
      {loading ? (
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-10 text-center text-sm text-[#77716A] flex flex-col items-center gap-2.5">
          <Loader2 className="w-6 h-6 text-[#C49A4A] animate-spin" />
          <span>Loading products...</span>
        </div>
      ) : products.length === 0 ? (
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-10 text-center space-y-3">
          <p className="font-serif text-xl font-semibold text-[#252525]">
            No products match your filter
          </p>
          <p className="text-xs sm:text-sm text-[#77716A]">
            Add a new jewellery piece or clear your active filters.
          </p>
          <Link
            to="/admin/products/new"
            className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 bg-[#252525] text-white text-xs sm:text-sm font-medium rounded-xl hover:bg-[#3a3a3a]"
          >
            Add New Product
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {products.map((prod, idx) => {
            const media = pickCardMedia(prod.images)
            const thumbSrc = optimizeImageUrl(
              media?.image_url || getFallbackProductImage(prod, idx),
              600
            )
            const isAvailable = prod.availability === 'available'
            const hasVisiblePrice =
              prod.show_price && prod.price !== null && prod.price !== undefined
            const isDup = duplicatingId === prod.id

            return (
              <div
                key={prod.id}
                className="bg-white border border-[#E8DDC8] rounded-2xl overflow-hidden shadow-2xs hover:border-[#C49A4A] transition-colors flex flex-col"
              >
                <div className="relative aspect-[16/11] w-full bg-[#FAF5EB] overflow-hidden">
                  {isVideoMedia(media) ? (
                    <video
                      src={thumbSrc}
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover bg-black"
                    />
                  ) : (
                    <img
                      src={thumbSrc}
                      alt={prod.name}
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  )}

                  <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1.5 pointer-events-none">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium rounded-full border shadow-2xs ${
                        isAvailable
                          ? 'bg-white/95 text-emerald-700 border-emerald-200'
                          : 'bg-white/95 text-red-600 border-red-200'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isAvailable ? 'bg-emerald-600' : 'bg-red-600'
                        }`}
                      />
                      {isAvailable ? 'Available' : 'Unavailable'}
                    </span>

                    {!prod.is_published && (
                      <span className="px-2 py-0.5 text-[10px] font-medium bg-[#252525]/85 text-[#E5D2A5] rounded-full">
                        Draft
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div className="space-y-1">
                    <h3 className="font-serif text-lg font-semibold text-[#252525] truncate">
                      {prod.name}
                    </h3>
                    <p className="text-xs text-[#77716A] truncate">
                      {prod.category?.name || 'Jewellery'}
                    </p>
                    <p className="pt-1">
                      {hasVisiblePrice ? (
                        <span className="text-base font-semibold text-[#252525]">
                          {formatINR(prod.price)}
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[#9A742E]">
                          Price on Enquiry
                        </span>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 pt-2.5 border-t border-[#E8DDC8]/60">
                    <button
                      type="button"
                      onClick={() => setViewTarget(prod)}
                      className="flex-1 min-h-[34px] px-2 py-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-[#4A433B] bg-[#FCF9F3] border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#77716A]" />
                      <span>View</span>
                    </button>
                    <Link
                      to={`/admin/products/${prod.id}/edit`}
                      className="flex-1 min-h-[34px] px-2 py-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-[#4A433B] bg-[#FCF9F3] border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A]"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#9A742E]" />
                      <span>Edit</span>
                    </Link>
                    <button
                      type="button"
                      disabled={isDup}
                      onClick={() => handleDuplicate(prod)}
                      title="Duplicate product"
                      aria-label={`Duplicate ${prod.name}`}
                      className="min-w-[34px] min-h-[34px] p-1.5 inline-flex items-center justify-center text-[#4A433B] bg-[#FCF9F3] border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A] disabled:opacity-50 cursor-pointer"
                    >
                      {isDup ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9A742E]" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(prod)}
                      title="Delete product"
                      aria-label={`Delete ${prod.name}`}
                      className="min-w-[34px] min-h-[34px] p-1.5 inline-flex items-center justify-center text-red-600 bg-red-50/50 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Pagination Footer (shown when 10 or more products exist) */}
      {!loading && meta.total >= PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 text-xs sm:text-sm text-[#77716A]">
          <p>
            Showing {rangeStart} to {rangeEnd} of {meta.total} products
          </p>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: meta.total_pages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setPage(pageNum)}
                className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  pageNum === page
                    ? 'bg-[#D5AC5C] text-white shadow-2xs'
                    : 'bg-white border border-[#E8DDC8] text-[#4A433B] hover:border-[#C49A4A]'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="w-8 h-8 rounded-lg bg-white border border-[#E8DDC8] text-[#4A433B] inline-flex items-center justify-center hover:border-[#C49A4A] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={page >= meta.total_pages}
              onClick={() => setPage((p) => Math.min(meta.total_pages, p + 1))}
              aria-label="Next page"
              className="w-8 h-8 rounded-lg bg-white border border-[#E8DDC8] text-[#4A433B] inline-flex items-center justify-center hover:border-[#C49A4A] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* View Product Details Modal */}
      {viewTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
        >
          <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-[#E8DDC8] max-w-3xl w-full max-h-[92vh] overflow-y-auto p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E8DDC8]/70">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 text-xs font-medium rounded-full border ${
                      viewTarget.availability === 'available'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-red-50 text-red-600 border-red-200'
                    }`}
                  >
                    {viewTarget.availability === 'available' ? 'Available' : 'Unavailable'}
                  </span>
                </div>
                <h2 className="font-serif text-2xl font-semibold text-[#252525] mt-1.5">
                  {viewTarget.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                aria-label="Close product details"
                className="p-1.5 text-[#77716A] hover:text-[#252525] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              <div className="md:col-span-6">
                <ProductGallery
                  images={viewTarget.images || []}
                  productName={viewTarget.name}
                />
              </div>

              <div className="md:col-span-6 space-y-4">
                <dl className="divide-y divide-[#E8DDC8]/60 text-sm">
                  <div className="py-2 flex justify-between gap-3">
                    <dt className="text-[#77716A]">Category</dt>
                    <dd className="font-medium text-[#252525]">
                      {viewTarget.category?.name || 'Uncategorized'}
                    </dd>
                  </div>
                  <div className="py-2 flex justify-between gap-3">
                    <dt className="text-[#77716A]">Price</dt>
                    <dd className="font-medium text-[#252525]">
                      {viewTarget.price !== null && viewTarget.price !== undefined
                        ? formatINR(viewTarget.price)
                        : 'Not set'}
                      {viewTarget.price !== null && !viewTarget.show_price && (
                        <span className="ml-1.5 text-xs text-[#9A742E] font-normal">
                          (Hidden publicly)
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>

                {viewTarget.description && (
                  <div className="pt-2 border-t border-[#E8DDC8]/60">
                    <p className="text-xs font-semibold uppercase tracking-wider text-[#9A742E] mb-1">
                      Description
                    </p>
                    <p className="text-xs sm:text-sm text-[#4A433B] leading-relaxed whitespace-pre-line">
                      {viewTarget.description}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Link
                    to={`/admin/products/${viewTarget.id}/edit`}
                    className="flex-1 min-h-[42px] px-4 py-2 inline-flex items-center justify-center gap-1.5 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] text-white text-xs sm:text-sm font-semibold rounded-xl"
                  >
                    <Edit3 className="w-4 h-4" />
                    Edit Product
                  </Link>
                  <button
                    type="button"
                    onClick={() => setViewTarget(null)}
                    className="min-h-[42px] px-4 py-2 border border-[#E8DDC8] text-xs sm:text-sm font-medium rounded-xl text-[#252525] hover:bg-[#FAF5EB] cursor-pointer"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Product"
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"? This will also remove its stored media.`}
        confirmLabel="Delete Product"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
