import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Edit3,
  Link2,
  Star,
  Trash2,
  Upload,
} from 'lucide-react'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import { isVideoMedia, optimizeImageUrl } from '../../utils/formatters'
import ConfirmDialog from '../../components/common/ConfirmDialog'
import { EmptyState, ErrorBanner } from '../../components/common/LoadingState'

export default function AdminGalleryPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)

  const loadGallery = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await adminApi.getAdminGallery()
      setItems(data || [])
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to load gallery items.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadGallery()
  }, [])

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await adminApi.deleteGalleryItem(deleteTarget.id)
      setItems((prev) => prev.filter((it) => it.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to delete gallery item.'))
      setDeleteTarget(null)
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs tracking-[0.2em] uppercase text-[#9A742E] mb-1">
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#252525]">
            Gallery
          </h1>
          <p className="text-xs sm:text-sm text-[#77716A] mt-1">
            Upload photos and videos to appear in the moving side-by-side showcase on the customer homepage.
          </p>
        </div>

        <Link
          to="/admin/gallery/new"
          className="min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-xs transition-opacity shrink-0"
        >
          <Upload className="w-4 h-4" />
          <span>Upload Media</span>
        </Link>
      </div>

      {error && <ErrorBanner message={error} onRetry={loadGallery} />}

      {loading ? (
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-8 text-center text-sm text-[#77716A]">
          Loading gallery...
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="No gallery media yet"
          description="Click Upload Media above to add jewellery photos or showcase videos for your storefront."
        />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {items.map((item, idx) => {
            const itemIsVideo =
              item.media_type === 'video' || isVideoMedia(item.media_url)
            const isDraft = item.publishing_status === 'draft'
            const isShownOnSite =
              item.show_on_website !== undefined
                ? Boolean(item.show_on_website)
                : Boolean(item.is_active)
            const isPublicVisible = !isDraft && isShownOnSite

            return (
              <div
                key={item.id}
                className="bg-white border border-[#E8DDC8] rounded-2xl overflow-hidden shadow-2xs flex flex-col"
              >
                <div className="relative aspect-[4/5] bg-[#F8F5EF]">
                  {itemIsVideo ? (
                    <video
                      src={optimizeImageUrl(item.media_url)}
                      poster={
                        item.thumbnail_url
                          ? optimizeImageUrl(item.thumbnail_url, 640)
                          : undefined
                      }
                      controls
                      muted
                      playsInline
                      preload="metadata"
                      className="w-full h-full object-cover bg-black"
                    />
                  ) : (
                    <img
                      src={optimizeImageUrl(item.media_url, 640)}
                      alt={item.title || `Gallery item ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-1.5 pointer-events-none">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider bg-black/75 text-white rounded">
                        {itemIsVideo ? 'Video' : 'Image'}
                      </span>
                      {item.is_featured && (
                        <span className="px-2 py-0.5 text-[10px] font-medium bg-[#D5AC5C] text-white rounded inline-flex items-center gap-1">
                          <Star className="w-2.5 h-2.5 fill-current" /> Featured
                        </span>
                      )}
                    </div>

                    <span
                      className={`px-2 py-0.5 text-[10px] font-medium rounded-full border ${
                        isPublicVisible
                          ? 'bg-emerald-50/95 text-emerald-700 border-emerald-200'
                          : isDraft
                            ? 'bg-neutral-100/95 text-neutral-700 border-neutral-300'
                            : 'bg-amber-50/95 text-amber-800 border-amber-200'
                      }`}
                    >
                      {isDraft ? 'Draft' : isShownOnSite ? 'Published' : 'Hidden'}
                    </span>
                  </div>
                </div>

                <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-serif text-base font-semibold text-[#252525] line-clamp-1">
                        {item.title || `Gallery Item #${item.id}`}
                      </h3>
                      {item.gallery_category && (
                        <span className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-[#FAF5EB] border border-[#E8DDC8] text-[#9A742E] shrink-0">
                          {item.gallery_category}
                        </span>
                      )}
                    </div>

                    {item.description && (
                      <p className="text-xs text-[#77716A] line-clamp-2">
                        {item.description}
                      </p>
                    )}

                    {item.linked_product && (
                      <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#9A742E]">
                        <Link2 className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          Linked: {item.linked_product.name}
                        </span>
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2.5 border-t border-[#E8DDC8]/60">
                    <Link
                      to={`/admin/gallery/${item.id}/edit`}
                      className="min-h-[34px] px-2.5 py-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#4A433B] bg-[#FCF9F3] border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A]"
                    >
                      <Edit3 className="w-3.5 h-3.5 text-[#9A742E]" />
                      <span>Edit</span>
                    </Link>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label="Delete gallery item"
                      className="min-h-[34px] px-2.5 py-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-red-600 bg-red-50/50 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Gallery Item"
        message="Remove this item permanently from the Gallery and storage?"
        confirmLabel="Delete"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  )
}
