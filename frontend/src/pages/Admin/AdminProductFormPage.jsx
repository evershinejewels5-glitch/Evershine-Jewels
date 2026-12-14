import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  ImagePlus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import { isVideoMedia, optimizeImageUrl } from '../../utils/formatters'

const INITIAL_FORM = {
  name: '',
  description: '',
  category_id: '',
  price: '',
  show_price: true,
  availability: 'available',
}

export default function AdminProductFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const [form, setForm] = useState(INITIAL_FORM)
  const [images, setImages] = useState([])
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [manualUrl, setManualUrl] = useState('')

  useEffect(() => {
    let active = true
    const loadData = async () => {
      setLoading(true)
      setError('')
      try {
        const cats = await adminApi.getAdminCategories()
        if (!active) return
        setCategories(cats)

        if (isEditing) {
          const prod = await adminApi.getAdminProduct(id)
          if (!active) return
          setForm({
            name: prod.name || '',
            description: prod.description || '',
            category_id: String(prod.category_id || ''),
            price: prod.price !== null && prod.price !== undefined ? String(prod.price) : '',
            show_price: Boolean(prod.show_price),
            availability: prod.availability || 'available',
          })
          setImages(prod.images || [])
        } else if (cats.length > 0) {
          setForm((prev) => ({ ...prev, category_id: String(cats[0].id) }))
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load product form.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    loadData()
    return () => {
      active = false
    }
  }, [id, isEditing])

  const handleField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  const handleFilesSelected = async (e) => {
    const files = Array.from(e.target.files || [])
    e.target.value = ''
    if (files.length === 0) return

    setUploadError('')
    setUploading(true)
    try {
      const uploadedItems = []
      for (let i = 0; i < files.length; i += 1) {
        const res = await adminApi.uploadImage(files[i], {
          folder: 'products',
          productId: isEditing ? Number(id) : null,
          isPrimary: images.length === 0 && i === 0,
        })
        uploadedItems.push({
          id: res.product_image_id || undefined,
          image_url: res.image_url,
          public_id: res.public_id,
          media_type: res.media_type || (files[i].type?.startsWith('video/') ? 'video' : 'image'),
          is_primary: images.length === 0 && i === 0,
          display_order: images.length + uploadedItems.length,
        })
      }
      setImages((prev) => [...prev, ...uploadedItems])
    } catch (err) {
      setUploadError(
        getApiErrorMessage(err, 'Failed to upload media. Ensure S3 storage credentials are configured.')
      )
    } finally {
      setUploading(false)
    }
  }

  const handleAddManualUrl = () => {
    const trimmed = manualUrl.trim()
    if (!trimmed) return
    setImages((prev) => [
      ...prev,
      {
        image_url: trimmed,
        public_id: null,
        media_type: isVideoMedia(trimmed) ? 'video' : 'image',
        is_primary: prev.length === 0,
        display_order: prev.length,
      },
    ])
    setManualUrl('')
  }

  const handleSetPrimary = (targetIdx) => {
    setImages((prev) =>
      prev.map((img, idx) => ({
        ...img,
        is_primary: idx === targetIdx,
      }))
    )
  }

  const handleMoveImage = (idx, direction) => {
    const target = idx + direction
    if (target < 0 || target >= images.length) return
    setImages((prev) => {
      const copy = [...prev]
      const [moved] = copy.splice(idx, 1)
      copy.splice(target, 0, moved)
      return copy.map((img, order) => ({ ...img, display_order: order }))
    })
  }

  const handleRemoveImage = async (idx) => {
    const target = images[idx]
    if (!target) return

    if (target.id && isEditing) {
      try {
        await adminApi.deleteProductImage(target.id)
      } catch (err) {
        setUploadError(getApiErrorMessage(err, 'Failed to delete image.'))
        return
      }
    } else if (target.public_id) {
      adminApi.destroyUnattachedImage(target.public_id).catch(() => {})
    }

    setImages((prev) => {
      const next = prev.filter((_, i) => i !== idx)
      if (next.length > 0 && !next.some((img) => img.is_primary)) {
        next[0] = { ...next[0], is_primary: true }
      }
      return next.map((img, order) => ({ ...img, display_order: order }))
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!form.name.trim() || !form.category_id) {
      setError('Please complete Product Name and Category.')
      return
    }
    if (form.price !== '' && Number(form.price) < 0) {
      setError('Price cannot be negative.')
      return
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || null,
      category_id: Number(form.category_id),
      price: form.price === '' ? null : Number(form.price),
      show_price: Boolean(form.show_price),
      availability: form.availability,
      ...(isEditing ? {} : { is_published: true }),
      images: images.map((img, idx) => ({
        id: img.id || undefined,
        image_url: img.image_url,
        public_id: img.public_id || null,
        media_type: img.media_type || (isVideoMedia(img) ? 'video' : 'image'),
        is_primary: Boolean(img.is_primary),
        display_order: idx,
      })),
    }

    setSaving(true)
    try {
      if (isEditing) {
        await adminApi.updateProduct(id, payload)
      } else {
        await adminApi.createProduct(payload)
      }
      navigate('/admin/products')
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to save product.'))
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white border border-[#E5D2A5]/60 rounded-xl p-8 text-center text-sm text-[#777777]">
        Loading product editor...
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            to="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777777] hover:text-[#252525] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Products
          </Link>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#252525]">
            {isEditing ? 'Edit Product' : 'Add New Product'}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Core Product Details */}
        <div className="bg-white border border-[#E5D2A5]/60 rounded-xl p-5 sm:p-6 space-y-5">
          <h2 className="font-serif text-xl font-semibold text-[#252525] border-b border-[#E5D2A5]/40 pb-3">
            Product Information
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => handleField('name', e.target.value)}
                placeholder="e.g. Traditional Gold Necklace"
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-lg text-base sm:text-sm focus:outline-none focus:border-[#C6A15B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Category *
              </label>
              <select
                required
                value={form.category_id}
                onChange={(e) => handleField('category_id', e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-lg text-base sm:text-sm focus:outline-none focus:border-[#C6A15B]"
              >
                <option value="">Select Category</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} {!cat.is_active ? '(Inactive)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Price (₹ INR, Optional)
              </label>
              <input
                type="number"
                step="1"
                min="0"
                value={form.price}
                onChange={(e) => handleField('price', e.target.value)}
                placeholder="Leave blank if price on enquiry"
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-lg text-base sm:text-sm focus:outline-none focus:border-[#C6A15B]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Availability
              </label>
              <select
                value={form.availability}
                onChange={(e) => handleField('availability', e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-lg text-base sm:text-sm focus:outline-none focus:border-[#C6A15B]"
              >
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 sm:pt-6">
              <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.show_price}
                  onChange={(e) => handleField('show_price', e.target.checked)}
                  className="w-4 h-4 accent-[#C6A15B]"
                />
                <span>Show Price Publicly</span>
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
              Description
            </label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => handleField('description', e.target.value)}
              placeholder="Describe craftsmanship, finish, occasion, or sizing notes..."
              className="w-full px-3.5 py-2.5 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-lg text-base sm:text-sm focus:outline-none focus:border-[#C6A15B]"
            />
          </div>
        </div>

        {/* Product Images & Videos Gallery Management */}
        <div className="bg-white border border-[#E5D2A5]/60 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E5D2A5]/40 pb-3">
            <div>
              <h2 className="font-serif text-xl font-semibold text-[#252525]">
                Product Images &amp; Videos
              </h2>
              <p className="text-xs text-[#777777]">
                Upload photos (JPEG, PNG, WebP, AVIF up to 4 MB) and videos (MP4, WebM, MOV), choose primary media, and reorder.
              </p>
            </div>

            <label className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#F8F5EF] border border-[#C6A15B] text-xs font-medium text-[#252525] rounded-lg hover:bg-[#EFE7D6] cursor-pointer">
              <Upload className="w-4 h-4 text-[#9A742E]" />
              {uploading ? 'Uploading...' : 'Upload Images / Videos'}
              <input
                type="file"
                multiple
                accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
                disabled={uploading}
                onChange={handleFilesSelected}
                className="hidden"
              />
            </label>
          </div>

          {uploadError && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-800">
              {uploadError}
            </div>
          )}

          {/* Optional Direct URL Input */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={manualUrl}
              onChange={(e) => setManualUrl(e.target.value)}
              placeholder="Or paste image or video URL..."
              className="flex-1 min-h-[44px] px-3.5 py-2 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-lg text-base sm:text-sm focus:outline-none focus:border-[#C6A15B]"
            />
            <button
              type="button"
              onClick={handleAddManualUrl}
              className="min-h-[44px] px-4 py-2 border border-[#E5D2A5] text-xs font-medium rounded-lg hover:border-[#C6A15B] cursor-pointer"
            >
              Add URL
            </button>
          </div>

          {images.length === 0 ? (
            <div className="border border-dashed border-[#E5D2A5] rounded-xl p-8 text-center text-sm text-[#777777]">
              <ImagePlus className="w-8 h-8 text-[#C6A15B] mx-auto mb-2" />
              No product media added yet. Upload high-resolution jewellery photos or showcase videos above.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {images.map((img, idx) => {
                const itemIsVideo = isVideoMedia(img)
                return (
                <div
                  key={img.id || `${img.image_url}-${idx}`}
                  className={`border rounded-xl overflow-hidden bg-[#F8F5EF]/40 flex flex-col ${
                    img.is_primary ? 'border-[#C6A15B] ring-1 ring-[#C6A15B]' : 'border-[#E5D2A5]'
                  }`}
                >
                  <div className="relative aspect-[4/5] bg-white">
                    {itemIsVideo ? (
                      <video
                        src={optimizeImageUrl(img.image_url)}
                        controls
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover bg-black"
                      />
                    ) : (
                      <img
                        src={optimizeImageUrl(img.image_url, 400)}
                        alt={`Product view ${idx + 1}`}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute top-2 left-2 flex items-center gap-1 pointer-events-none">
                      {img.is_primary && (
                        <span className="px-2 py-0.5 text-[10px] font-medium bg-[#252525] text-[#E5D2A5] rounded">
                          Primary
                        </span>
                      )}
                      {itemIsVideo && (
                        <span className="px-2 py-0.5 text-[10px] font-medium bg-black/75 text-white rounded">
                          Video
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="p-2 flex items-center justify-between gap-1 bg-white border-t border-[#E5D2A5]/40">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveImage(idx, -1)}
                        title="Move earlier"
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center p-1.5 border border-[#E5D2A5] rounded disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === images.length - 1}
                        onClick={() => handleMoveImage(idx, 1)}
                        title="Move later"
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center p-1.5 border border-[#E5D2A5] rounded disabled:opacity-35 cursor-pointer"
                      >
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleSetPrimary(idx)}
                        title="Set as primary image"
                        className={`min-w-[34px] min-h-[34px] inline-flex items-center justify-center p-1.5 rounded border cursor-pointer ${
                          img.is_primary
                            ? 'bg-[#C6A15B] text-white border-[#C6A15B]'
                            : 'border-[#E5D2A5] text-[#777777] hover:text-[#252525]'
                        }`}
                      >
                        <Star className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveImage(idx)}
                        title="Remove image"
                        className="min-w-[34px] min-h-[34px] inline-flex items-center justify-center p-1.5 border border-red-200 text-red-600 rounded hover:bg-red-50 cursor-pointer"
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
        </div>

        <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <Link
            to="/admin/products"
            className="min-h-[46px] px-6 py-2.5 inline-flex items-center justify-center bg-white border border-[#E5D2A5] text-sm font-medium rounded-lg hover:bg-[#F8F5EF]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || uploading}
            className="min-h-[46px] px-7 py-2.5 bg-[#252525] text-white text-sm font-medium rounded-lg hover:bg-[#3a3a3a] disabled:opacity-60 transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Product'}
          </button>
        </div>
      </form>
    </div>
  )
}
