import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  List,
  Loader2,
  Package,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import { formatWeightNumber, isVideoMedia, optimizeImageUrl, pickCardMedia } from '../../utils/formatters'
import { ErrorBanner } from '../../components/common/LoadingState'

const PAGE_SIZE = 10

const FALLBACK_CATEGORY_IMAGES = [
  '/images/samples/necklace-1.svg',
  '/images/samples/earrings-1.jpg',
  '/images/samples/bangles-1.jpg',
  '/images/samples/ring-1.svg',
  '/images/samples/chain-1.svg',
  '/images/samples/pendant-1.svg',
]

function getCategoryImage(cat, idx = 0) {
  if (cat?.image_url) return optimizeImageUrl(cat.image_url, 600)
  const slot = ((cat?.id || idx) % FALLBACK_CATEGORY_IMAGES.length)
  return FALLBACK_CATEGORY_IMAGES[slot]
}

const EMPTY_CATEGORY = {
  id: null,
  name: '',
  description: '',
  image_url: '',
  image_public_id: '',
  display_order: 0,
  show_on_homepage: true,
  is_active: true,
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [page, setPage] = useState(1)

  // Create / Edit modal
  const [formOpen, setFormOpen] = useState(false)
  const [form, setForm] = useState(EMPTY_CATEGORY)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  // View details modal
  const [viewTarget, setViewTarget] = useState(null)
  const [viewProducts, setViewProducts] = useState([])
  const [viewLoading, setViewLoading] = useState(false)
  const [viewError, setViewError] = useState('')

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadCategories = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.getAdminCategories()
      setCategories(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load categories.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadCategories()
  }, [])

  const totalPages = Math.max(1, Math.ceil(categories.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paginatedCategories = useMemo(() => {
    const startIdx = (safePage - 1) * PAGE_SIZE
    return categories.slice(startIdx, startIdx + PAGE_SIZE)
  }, [categories, safePage])

  const openCreate = () => {
    setForm({
      ...EMPTY_CATEGORY,
      display_order: categories.length,
    })
    setFormError('')
    setFormOpen(true)
  }

  const openEdit = (cat) => {
    setForm({
      id: cat.id,
      name: cat.name || '',
      description: cat.description || '',
      image_url: cat.image_url || '',
      image_public_id: cat.image_public_id || '',
      display_order: Number(cat.display_order ?? 0),
      show_on_homepage: cat.show_on_homepage !== false,
      is_active: Boolean(cat.is_active),
    })
    setFormError('')
    setFormOpen(true)
  }

  const openView = async (cat) => {
    setViewTarget(cat)
    setViewProducts([])
    setViewError('')
    setViewLoading(true)
    try {
      const res = await adminApi.getAdminProducts({ category_id: cat.id, page_size: 20 })
      setViewProducts(res?.items || [])
    } catch (err) {
      setViewError(getApiErrorMessage(err, 'Unable to load assigned products.'))
    } finally {
      setViewLoading(false)
    }
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    setFormError('')
    setUploading(true)
    try {
      const uploaded = await adminApi.uploadImage(file, { folder: 'categories' })
      setForm((prev) => ({
        ...prev,
        image_url: uploaded.image_url,
        image_public_id: uploaded.public_id,
      }))
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to upload category image.'))
    } finally {
      setUploading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    if (!form.name.trim() || form.name.trim().length < 2) {
      setFormError('Category name must be at least 2 characters.')
      return
    }
    setSaving(true)
    try {
      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || null,
        image_url: form.image_url.trim() || null,
        image_public_id: form.image_public_id.trim() || null,
        display_order: Math.max(0, Number(form.display_order) || 0),
        show_on_homepage: Boolean(form.show_on_homepage),
        is_active: Boolean(form.is_active),
      }
      if (form.id) {
        await adminApi.updateCategory(form.id, payload)
        setNotice(`Category "${payload.name}" updated.`)
      } else {
        await adminApi.createCategory(payload)
        setNotice(`Category "${payload.name}" created.`)
      }
      setFormOpen(false)
      await loadCategories()
    } catch (err) {
      setFormError(getApiErrorMessage(err, 'Failed to save category.'))
    } finally {
      setSaving(false)
    }
  }

  const handleDeactivateInstead = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await adminApi.updateCategory(deleteTarget.id, { is_active: false })
      setNotice(`Category "${deleteTarget.name}" deactivated (products kept intact).`)
      setDeleteTarget(null)
      await loadCategories()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to deactivate category.'))
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await adminApi.deleteCategory(deleteTarget.id)
      setNotice(`Category "${deleteTarget.name}" deleted.`)
      setDeleteTarget(null)
      await loadCategories()
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete category.'))
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  const rangeStart = categories.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1
  const rangeEnd = Math.min(safePage * PAGE_SIZE, categories.length)

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Page Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#252525] leading-tight">
              Categories
            </h1>
            <p className="text-xs sm:text-sm text-[#77716A] mt-0.5">
            </p>
          </div>
        </div>

        {/* Right Action: Add New Category */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[40px] inline-flex items-center justify-center gap-1.5 px-4 py-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] hover:opacity-95 text-white text-xs sm:text-sm font-semibold rounded-xl shadow-xs transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add New Category</span>
          </button>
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

      {error && <ErrorBanner message={error} onRetry={loadCategories} />}

      {/* Category Cards Grid */}
      {loading ? (
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-10 text-center text-sm text-[#77716A] flex flex-col items-center gap-2.5">
          <Loader2 className="w-6 h-6 text-[#C49A4A] animate-spin" />
          <span>Loading categories...</span>
        </div>
      ) : paginatedCategories.length === 0 ? (
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-10 text-center space-y-3">
          <p className="font-serif text-xl font-semibold text-[#252525]">
            No categories found
          </p>
          <p className="text-xs sm:text-sm text-[#77716A]">
            Create your first jewellery category to organize your catalogue.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="min-h-[42px] px-5 py-2 bg-[#252525] text-white text-xs sm:text-sm font-medium rounded-xl hover:bg-[#3a3a3a] cursor-pointer"
          >
            Add New Category
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {paginatedCategories.map((cat, idx) => (
            <div
              key={cat.id}
              className="bg-white border border-[#E8DDC8] rounded-2xl overflow-hidden shadow-2xs hover:border-[#C49A4A] transition-colors flex flex-col"
            >
              <div className="aspect-[16/10] w-full bg-[#FAF5EB] overflow-hidden">
                <img
                  src={getCategoryImage(cat, idx)}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-serif text-xl font-semibold text-[#252525] truncate">
                      {cat.name}
                    </h3>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 text-[11px] font-medium rounded-full border ${
                        cat.is_active
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-red-50 text-red-600 border-red-200'
                      }`}
                    >
                      {cat.is_active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                  <p className="text-xs text-[#77716A] mt-0.5">
                    {cat.product_count} Product{cat.product_count === 1 ? '' : 's'}
                    {cat.show_on_homepage === false && (
                      <span className="ml-2 text-[11px] text-[#9A742E]">• Hidden on Home</span>
                    )}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-1.5 pt-2.5 border-t border-[#E8DDC8]/60">
                  <button
                    type="button"
                    onClick={() => openView(cat)}
                    className="min-h-[34px] px-2 py-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-[#4A433B] bg-[#FCF9F3] border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A] cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#77716A]" />
                    <span>View</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => openEdit(cat)}
                    className="min-h-[34px] px-2 py-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-[#4A433B] bg-[#FCF9F3] border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5 text-[#9A742E]" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cat)}
                    className="min-h-[34px] px-2 py-1 inline-flex items-center justify-center gap-1 text-xs font-medium text-red-600 bg-red-50/50 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination Footer (shown when 10 or more categories exist) */}
      {!loading && categories.length >= PAGE_SIZE && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-1 text-xs sm:text-sm text-[#77716A]">
          <p>
            Showing {rangeStart} to {rangeEnd} of {categories.length} categories
          </p>

          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
              <button
                key={pageNum}
                type="button"
                onClick={() => setPage(pageNum)}
                className={`w-8 h-8 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  pageNum === safePage
                    ? 'bg-[#D5AC5C] text-white shadow-2xs'
                    : 'bg-white border border-[#E8DDC8] text-[#4A433B] hover:border-[#C49A4A]'
                }`}
              >
                {pageNum}
              </button>
            ))}

            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              aria-label="Previous page"
              className="w-8 h-8 rounded-lg bg-white border border-[#E8DDC8] text-[#4A433B] inline-flex items-center justify-center hover:border-[#C49A4A] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              aria-label="Next page"
              className="w-8 h-8 rounded-lg bg-white border border-[#E8DDC8] text-[#4A433B] inline-flex items-center justify-center hover:border-[#C49A4A] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* View Category Details Modal */}
      {viewTarget && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-[#E8DDC8] max-w-2xl w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#E8DDC8]/70">
              <div className="flex items-center gap-3.5 min-w-0">
                <img
                  src={getCategoryImage(viewTarget)}
                  alt={viewTarget.name}
                  className="w-16 h-12 rounded-xl object-cover border border-[#E8DDC8] shrink-0"
                />
                <div className="min-w-0">
                  <h2 className="font-serif text-2xl font-semibold text-[#252525] truncate">
                    {viewTarget.name}
                  </h2>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#77716A] mt-0.5">
                    <span>/{viewTarget.slug}</span>
                    <span>•</span>
                    <span>Order: {viewTarget.display_order ?? 0}</span>
                    <span>•</span>
                    <span>
                      {viewTarget.show_on_homepage === false
                        ? 'Hidden on Homepage'
                        : 'Shown on Homepage'}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewTarget(null)}
                aria-label="Close details"
                className="p-1.5 text-[#77716A] hover:text-[#252525] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {viewTarget.description && (
              <p className="text-sm text-[#4A433B] leading-relaxed">
                {viewTarget.description}
              </p>
            )}

            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#9A742E]">
                  Assigned Products ({viewTarget.product_count})
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    const target = viewTarget
                    setViewTarget(null)
                    openEdit(target)
                  }}
                  className="text-xs font-medium text-[#9A742E] hover:underline cursor-pointer"
                >
                  Edit Category
                </button>
              </div>

              {viewLoading ? (
                <div className="p-6 text-center text-xs text-[#77716A] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#C49A4A]" />
                  Loading products...
                </div>
              ) : viewError ? (
                <p className="text-xs text-red-600">{viewError}</p>
              ) : viewProducts.length === 0 ? (
                <div className="rounded-xl bg-[#FCF9F3] border border-[#E8DDC8] p-5 text-center text-xs text-[#77716A]">
                  <Package className="w-6 h-6 text-[#C49A4A] mx-auto mb-1.5" />
                  No products are currently assigned to this category.
                </div>
              ) : (
                <div className="divide-y divide-[#E8DDC8]/60 border border-[#E8DDC8] rounded-xl overflow-hidden">
                  {viewProducts.map((prod) => {
                    const media = pickCardMedia(prod.images)
                    const thumbSrc = optimizeImageUrl(
                      media?.image_url || '/images/samples/necklace-1.svg',
                      160
                    )
                    return (
                      <div
                        key={prod.id}
                        className="p-3 flex items-center justify-between gap-3 bg-white hover:bg-[#FCF9F3]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          {isVideoMedia(media) ? (
                            <video
                              src={thumbSrc}
                              muted
                              playsInline
                              preload="metadata"
                              className="w-10 h-12 rounded object-cover bg-black shrink-0"
                            />
                          ) : (
                            <img
                              src={thumbSrc}
                              alt={prod.name}
                              className="w-10 h-12 rounded object-cover bg-[#FAF5EB] shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#252525] truncate">
                              {prod.name}
                            </p>
                            <p className="text-xs text-[#77716A]">
                              {prod.product_code} • {prod.gold_purity} •{' '}
                              {formatWeightNumber(prod.weight)}g
                            </p>
                          </div>
                        </div>
                        <Link
                          to={`/admin/products/${prod.id}/edit`}
                          className="px-3 py-1.5 text-xs font-medium border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A] text-[#252525] shrink-0"
                        >
                          Edit Product
                        </Link>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Category Modal */}
      {formOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50">
          <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-[#E8DDC8] max-w-lg w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E8DDC8]/70">
              <h2 className="font-serif text-2xl font-semibold text-[#252525]">
                {form.id ? 'Edit Category' : 'Add New Category'}
              </h2>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 text-[#77716A] hover:text-[#252525] cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold tracking-wide text-[#3D352C] mb-1.5">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g. Mangalsutras"
                  className="w-full min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm focus:outline-none focus:border-[#C49A4A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-wide text-[#3D352C] mb-1.5">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm focus:outline-none focus:border-[#C49A4A]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold tracking-wide text-[#3D352C] mb-1.5">
                  Category Image
                </label>
                {form.image_url && (
                  <div className="mb-2 aspect-[16/9] w-full rounded-xl overflow-hidden border border-[#E8DDC8] bg-[#FAF5EB]">
                    <img
                      src={optimizeImageUrl(form.image_url, 600)}
                      alt="Category preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                )}
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={form.image_url}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        image_url: e.target.value,
                        image_public_id: '',
                      }))
                    }
                    placeholder="Image URL or upload"
                    className="flex-1 min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm focus:outline-none focus:border-[#C49A4A]"
                  />
                  <label className="min-h-[44px] px-4 py-2 inline-flex items-center justify-center gap-1.5 bg-[#FAF5EB] border border-[#C49A4A] text-xs font-medium rounded-xl cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#9A742E]" />
                    {uploading ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/avif"
                      onChange={handleImageUpload}
                      disabled={uploading}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold tracking-wide text-[#3D352C] mb-1.5">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.display_order}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, display_order: e.target.value }))
                    }
                    className="w-full min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm focus:outline-none focus:border-[#C49A4A]"
                  />
                </div>

                <div className="flex flex-col justify-center gap-2 pt-2">
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.is_active}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, is_active: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#C6A15B]"
                    />
                    <span>Active (visible on site)</span>
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={form.show_on_homepage}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, show_on_homepage: e.target.checked }))
                      }
                      className="w-4 h-4 accent-[#C6A15B]"
                    />
                    <span>Show on Homepage</span>
                  </label>
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5 pt-3 border-t border-[#E8DDC8]/60">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="min-h-[44px] w-full sm:w-auto px-4 py-2 border border-[#E8DDC8] text-sm rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploading}
                  className="min-h-[44px] w-full sm:w-auto px-5 py-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] text-white text-sm font-semibold rounded-xl hover:opacity-95 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal with Assigned Products Handling */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50"
        >
          <div className="bg-white rounded-t-2xl sm:rounded-2xl border border-[#E8DDC8] max-w-md w-full p-5 sm:p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5 text-red-600" />
              </div>
              <div>
                <h3 className="font-serif text-xl font-semibold text-[#252525]">
                  Delete Category
                </h3>
                <p className="text-xs sm:text-sm text-[#77716A] mt-1">
                  Are you sure you want to delete{' '}
                  <strong className="text-[#252525]">{deleteTarget.name}</strong>?
                </p>
              </div>
            </div>

            {Number(deleteTarget.product_count || 0) > 0 && (
              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900 space-y-2">
                <p>
                  <strong>Warning:</strong> {deleteTarget.product_count} product
                  {deleteTarget.product_count === 1 ? ' is' : 's are'} currently assigned to
                  this category. Deleting it will permanently remove{' '}
                  {deleteTarget.product_count === 1 ? 'that product' : 'all of those products'}{' '}
                  from the Products page as well.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={handleDeactivateInstead}
                    className="px-3 py-1.5 bg-white border border-amber-300 text-amber-900 font-medium rounded-lg hover:bg-amber-100/60 cursor-pointer"
                  >
                    Deactivate Instead
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const target = deleteTarget
                      setDeleteTarget(null)
                      openView(target)
                    }}
                    className="px-3 py-1.5 bg-white border border-[#E8DDC8] text-[#252525] font-medium rounded-lg hover:border-[#C49A4A] cursor-pointer"
                  >
                    View Products
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-2 pt-2 border-t border-[#E8DDC8]/60">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="min-h-[42px] px-4 py-2 border border-[#E8DDC8] text-xs sm:text-sm font-medium rounded-xl text-[#252525] hover:bg-[#FAF5EB] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDelete}
                className="min-h-[42px] px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-semibold rounded-xl disabled:opacity-60 cursor-pointer"
              >
                {deleting
                  ? 'Deleting...'
                  : Number(deleteTarget.product_count || 0) > 0
                    ? 'Delete Category & Products'
                    : 'Delete Category'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
