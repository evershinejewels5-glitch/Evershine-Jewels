import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  Film,
  Image as ImageIcon,
  Loader2,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import { isVideoMedia, optimizeImageUrl } from '../../utils/formatters'

const MAX_IMAGE_BYTES = 4 * 1024 * 1024 // 4 MB
const MAX_VIDEO_BYTES = 20 * 1024 * 1024 // 20 MB
const MAX_FILES_PER_ENTRY = 5

const ALLOWED_IMAGE_MIME = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
])
const ALLOWED_VIDEO_MIME = new Set([
  'video/mp4',
  'video/webm',
  'video/quicktime',
])

const PRESET_GALLERY_CATEGORIES = [
  'Bridal Showcase',
  'Showroom & Store',
  'Craftsmanship',
  'Festive Collection',
]

function formatBytes(bytes) {
  if (!bytes || Number.isNaN(bytes)) return ''
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function generateVideoThumbnail(file) {
  return new Promise((resolve) => {
    const videoUrl = URL.createObjectURL(file)
    const video = document.createElement('video')
    video.preload = 'metadata'
    video.muted = true
    video.playsInline = true
    video.src = videoUrl

    let settled = false
    const finish = (result) => {
      if (settled) return
      settled = true
      URL.revokeObjectURL(videoUrl)
      resolve(result)
    }

    const timeoutId = window.setTimeout(() => finish(null), 5000)

    video.onloadedmetadata = () => {
      const seekTime = video.duration && Number.isFinite(video.duration)
        ? Math.min(0.5, Math.max(0.05, video.duration * 0.15))
        : 0.1
      try {
        video.currentTime = seekTime
      } catch {
        window.clearTimeout(timeoutId)
        finish(null)
      }
    }

    video.onseeked = () => {
      try {
        const width = video.videoWidth || 640
        const height = video.videoHeight || 800
        const maxDim = 720
        const scale = Math.min(1, maxDim / Math.max(width, height))
        const canvas = document.createElement('canvas')
        canvas.width = Math.max(1, Math.round(width * scale))
        canvas.height = Math.max(1, Math.round(height * scale))
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          window.clearTimeout(timeoutId)
          finish(null)
          return
        }
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        canvas.toBlob(
          (blob) => {
            window.clearTimeout(timeoutId)
            if (!blob) {
              finish(null)
              return
            }
            const baseName = file.name.replace(/\.[^.]+$/, '') || 'video-thumb'
            const thumbFile = new File([blob], `${baseName}-thumb.jpg`, {
              type: 'image/jpeg',
            })
            const thumbPreviewUrl = URL.createObjectURL(blob)
            finish({ thumbFile, thumbPreviewUrl })
          },
          'image/jpeg',
          0.82
        )
      } catch {
        window.clearTimeout(timeoutId)
        finish(null)
      }
    }

    video.onerror = () => {
      window.clearTimeout(timeoutId)
      finish(null)
    }
  })
}

export default function AdminGalleryFormPage() {
  const { id } = useParams()
  const isEditing = Boolean(id)
  const navigate = useNavigate()

  const fileInputRef = useRef(null)
  const replaceInputRef = useRef(null)
  const replaceIdxRef = useRef(null)
  const stagedMediaRef = useRef([])

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [mediaType, setMediaType] = useState('image')
  const [galleryCategory, setGalleryCategory] = useState('')
  const [displayOrder, setDisplayOrder] = useState('')
  const [isFeatured, setIsFeatured] = useState(false)
  const [showOnWebsite, setShowOnWebsite] = useState(true)
  const [publishingStatus, setPublishingStatus] = useState('published')
  const [linkedProductId, setLinkedProductId] = useState('')

  // Each entry: { kind: 'new'|'existing', mediaType, file, previewUrl, thumbFile, thumbPreviewUrl, existingUrl, existingPublicId, existingThumbUrl, existingThumbPublicId, name, size }
  const [mediaEntries, setMediaEntries] = useState([])
  const [dragActive, setDragActive] = useState(false)

  const [categories, setCategories] = useState([])
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [uploadProgress, setUploadProgress] = useState('')
  const [error, setError] = useState('')
  const [fileError, setFileError] = useState('')

  useEffect(() => {
    stagedMediaRef.current = mediaEntries
  }, [mediaEntries])

  useEffect(() => {
    return () => {
      stagedMediaRef.current.forEach((entry) => {
        if (entry.kind === 'new') {
          if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl)
          if (entry.thumbPreviewUrl) URL.revokeObjectURL(entry.thumbPreviewUrl)
        }
      })
    }
  }, [])

  useEffect(() => {
    let active = true
    const loadFormData = async () => {
      setLoading(true)
      setError('')
      try {
        const [catsRes, prodsRes, existingItem] = await Promise.all([
          adminApi.getAdminCategories().catch(() => []),
          adminApi.getAdminProducts({ page_size: 100 }).catch(() => ({ items: [] })),
          isEditing ? adminApi.getAdminGalleryItem(id) : Promise.resolve(null),
        ])
        if (!active) return

        setCategories(Array.isArray(catsRes) ? catsRes : [])
        setProducts(Array.isArray(prodsRes?.items) ? prodsRes.items : [])

        if (existingItem) {
          const detectedType =
            existingItem.media_type === 'video' || isVideoMedia(existingItem.media_url)
              ? 'video'
              : 'image'
          setTitle(existingItem.title || '')
          setDescription(existingItem.description || '')
          setMediaType(detectedType)
          setGalleryCategory(existingItem.gallery_category || '')
          setDisplayOrder(
            existingItem.display_order !== null && existingItem.display_order !== undefined
              ? String(existingItem.display_order)
              : ''
          )
          setIsFeatured(Boolean(existingItem.is_featured))
          setShowOnWebsite(
            existingItem.show_on_website !== undefined
              ? Boolean(existingItem.show_on_website)
              : Boolean(existingItem.is_active)
          )
          setPublishingStatus(existingItem.publishing_status || 'published')
          setLinkedProductId(
            existingItem.linked_product_id ? String(existingItem.linked_product_id) : ''
          )
          setMediaEntries([
            {
              kind: 'existing',
              mediaType: detectedType,
              existingUrl: existingItem.media_url,
              existingPublicId: existingItem.public_id || null,
              existingThumbUrl: existingItem.thumbnail_url || null,
              existingThumbPublicId: existingItem.thumbnail_public_id || null,
              previewUrl: optimizeImageUrl(existingItem.media_url, 800),
              thumbPreviewUrl: existingItem.thumbnail_url
                ? optimizeImageUrl(existingItem.thumbnail_url, 600)
                : null,
              name: existingItem.title || 'Current media',
              size: 0,
            },
          ])
        }
      } catch (err) {
        if (active) setError(getApiErrorMessage(err, 'Unable to load gallery form.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    loadFormData()
    return () => {
      active = false
    }
  }, [id, isEditing])

  const categoryOptions = useMemo(() => {
    const seen = new Set()
    const merged = []
    const addOpt = (label) => {
      const cleaned = (label || '').trim()
      if (!cleaned) return
      const key = cleaned.toLowerCase()
      if (seen.has(key)) return
      seen.add(key)
      merged.push(cleaned)
    }
    categories.forEach((c) => addOpt(c.name))
    PRESET_GALLERY_CATEGORIES.forEach((p) => addOpt(p))
    if (galleryCategory) addOpt(galleryCategory)
    return merged
  }, [categories, galleryCategory])

  const validateSingleFile = (file, targetType) => {
    const mime = (file.type || '').toLowerCase()
    const ext = file.name.split('.').pop()?.toLowerCase() || ''

    if (targetType === 'image') {
      const validImage =
        ALLOWED_IMAGE_MIME.has(mime) || ['jpg', 'jpeg', 'png', 'webp', 'avif'].includes(ext)
      if (!validImage) {
        return `"${file.name}" is not a supported image format. Use JPG, PNG, WebP, or AVIF.`
      }
      if (file.size > MAX_IMAGE_BYTES) {
        return `"${file.name}" (${formatBytes(file.size)}) exceeds the 4 MB image size limit.`
      }
      return null
    }

    const validVideo =
      ALLOWED_VIDEO_MIME.has(mime) || ['mp4', 'webm', 'mov'].includes(ext)
    if (!validVideo) {
      return `"${file.name}" is not a supported video format. Use MP4, WebM, or MOV.`
    }
    if (file.size > MAX_VIDEO_BYTES) {
      return `"${file.name}" (${formatBytes(file.size)}) exceeds the 20 MB video size limit.`
    }
    return null
  }

  const buildNewEntry = async (file, targetType) => {
    const previewUrl = URL.createObjectURL(file)
    let thumbFile = null
    let thumbPreviewUrl = null

    if (targetType === 'video') {
      const thumb = await generateVideoThumbnail(file)
      if (thumb) {
        thumbFile = thumb.thumbFile
        thumbPreviewUrl = thumb.thumbPreviewUrl
      }
    }

    return {
      kind: 'new',
      mediaType: targetType,
      file,
      previewUrl,
      thumbFile,
      thumbPreviewUrl,
      name: file.name,
      size: file.size,
    }
  }

  const handleMediaTypeChange = (nextType) => {
    if (nextType === mediaType) return
    setFileError('')
    setError('')
    // Revoke and clear staged new files when switching media type
    mediaEntries.forEach((entry) => {
      if (entry.kind === 'new') {
        if (entry.previewUrl) URL.revokeObjectURL(entry.previewUrl)
        if (entry.thumbPreviewUrl) URL.revokeObjectURL(entry.thumbPreviewUrl)
      }
    })
    setMediaEntries([])
    setMediaType(nextType)
  }

  const processSelectedFiles = async (rawFiles) => {
    const files = Array.from(rawFiles || [])
    if (files.length === 0) return

    setFileError('')
    const maxAllowed = isEditing ? 1 : MAX_FILES_PER_ENTRY
    const availableSlots = Math.max(0, maxAllowed - mediaEntries.length)

    if (!isEditing && availableSlots === 0) {
      setFileError(`Maximum ${MAX_FILES_PER_ENTRY} files allowed per gallery upload.`)
      return
    }

    let filesToAdd = files
    if (!isEditing && files.length > availableSlots) {
      setFileError(
        `You can add up to ${MAX_FILES_PER_ENTRY} files per gallery entry. Only the first ${availableSlots} file(s) were selected.`
      )
      filesToAdd = files.slice(0, availableSlots)
    } else if (isEditing && files.length > 1) {
      filesToAdd = [files[0]]
    }

    const errors = []
    const built = []
    for (const file of filesToAdd) {
      const err = validateSingleFile(file, mediaType)
      if (err) {
        errors.push(err)
        continue
      }
      const entry = await buildNewEntry(file, mediaType)
      built.push(entry)
    }

    if (errors.length > 0) {
      setFileError(errors.join(' '))
    }

    if (built.length > 0) {
      setMediaEntries((prev) => (isEditing ? [built[0]] : [...prev, ...built]))
    }
  }

  const handleReplaceTrigger = (idx) => {
    replaceIdxRef.current = idx
    if (replaceInputRef.current) {
      replaceInputRef.current.value = ''
      replaceInputRef.current.click()
    }
  }

  const handleReplaceFileSelected = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    const idx = replaceIdxRef.current
    replaceIdxRef.current = null
    if (!file || idx === null || idx === undefined) return

    setFileError('')
    const validationErr = validateSingleFile(file, mediaType)
    if (validationErr) {
      setFileError(validationErr)
      return
    }

    const nextEntry = await buildNewEntry(file, mediaType)
    setMediaEntries((prev) =>
      prev.map((item, i) => {
        if (i !== idx) return item
        if (item.kind === 'new') {
          if (item.previewUrl) URL.revokeObjectURL(item.previewUrl)
          if (item.thumbPreviewUrl) URL.revokeObjectURL(item.thumbPreviewUrl)
        }
        return nextEntry
      })
    )
  }

  const handleRemoveEntry = (idx) => {
    setFileError('')
    setMediaEntries((prev) => {
      const target = prev[idx]
      if (target?.kind === 'new') {
        if (target.previewUrl) URL.revokeObjectURL(target.previewUrl)
        if (target.thumbPreviewUrl) URL.revokeObjectURL(target.thumbPreviewUrl)
      }
      return prev.filter((_, i) => i !== idx)
    })
  }

  const handleDrop = async (e) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)
    await processSelectedFiles(e.dataTransfer?.files)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setFileError('')

    if (!title.trim()) {
      setError('Please enter a Media Title.')
      return
    }
    if (!galleryCategory) {
      setError('Please select a Gallery Category.')
      return
    }
    if (mediaEntries.length === 0) {
      setFileError(`Please upload at least one ${mediaType} file before saving.`)
      return
    }

    const parsedOrder =
      displayOrder.trim() === '' ? null : Math.max(0, Number.parseInt(displayOrder, 10) || 0)
    const parsedProductId = linkedProductId ? Number(linkedProductId) : null

    setSubmitting(true)
    const uploadedCleanupIds = []

    try {
      if (isEditing) {
        const entry = mediaEntries[0]
        let finalMediaUrl = entry.existingUrl
        let finalPublicId = entry.existingPublicId
        let finalThumbUrl = entry.existingThumbUrl
        let finalThumbPublicId = entry.existingThumbPublicId

        if (entry.kind === 'new') {
          setUploadProgress('Uploading media file...')
          const uploadedMain = await adminApi.uploadImage(entry.file, { folder: 'gallery' })
          finalMediaUrl = uploadedMain.image_url
          finalPublicId = uploadedMain.public_id
          if (finalPublicId) uploadedCleanupIds.push(finalPublicId)

          finalThumbUrl = null
          finalThumbPublicId = null
          if (entry.thumbFile) {
            setUploadProgress('Uploading video thumbnail...')
            const uploadedThumb = await adminApi.uploadImage(entry.thumbFile, {
              folder: 'gallery',
            })
            finalThumbUrl = uploadedThumb.image_url
            finalThumbPublicId = uploadedThumb.public_id
            if (finalThumbPublicId) uploadedCleanupIds.push(finalThumbPublicId)
          }
        }

        setUploadProgress('Saving gallery item...')
        await adminApi.updateGalleryItem(id, {
          title: title.trim(),
          description: description.trim() || null,
          media_url: finalMediaUrl,
          public_id: finalPublicId,
          thumbnail_url: finalThumbUrl,
          thumbnail_public_id: finalThumbPublicId,
          media_type: mediaType,
          gallery_category: galleryCategory,
          display_order: parsedOrder ?? 0,
          is_featured: Boolean(isFeatured),
          show_on_website: Boolean(showOnWebsite),
          publishing_status: publishingStatus,
          linked_product_id: parsedProductId,
        })
      } else {
        for (let idx = 0; idx < mediaEntries.length; idx += 1) {
          const entry = mediaEntries[idx]
          setUploadProgress(
            mediaEntries.length > 1
              ? `Uploading file ${idx + 1} of ${mediaEntries.length}...`
              : 'Uploading media file...'
          )
          const uploadedMain = await adminApi.uploadImage(entry.file, { folder: 'gallery' })
          if (uploadedMain.public_id) uploadedCleanupIds.push(uploadedMain.public_id)

          let thumbUrl = null
          let thumbPublicId = null
          if (entry.thumbFile) {
            setUploadProgress(
              mediaEntries.length > 1
                ? `Uploading thumbnail ${idx + 1} of ${mediaEntries.length}...`
                : 'Uploading video thumbnail...'
            )
            const uploadedThumb = await adminApi.uploadImage(entry.thumbFile, {
              folder: 'gallery',
            })
            thumbUrl = uploadedThumb.image_url
            thumbPublicId = uploadedThumb.public_id
            if (thumbPublicId) uploadedCleanupIds.push(thumbPublicId)
          }

          setUploadProgress('Saving gallery metadata...')
          await adminApi.createGalleryItem({
            title:
              mediaEntries.length > 1 ? `${title.trim()} (${idx + 1})` : title.trim(),
            description: description.trim() || null,
            media_url: uploadedMain.image_url,
            public_id: uploadedMain.public_id,
            thumbnail_url: thumbUrl,
            thumbnail_public_id: thumbPublicId,
            media_type: mediaType,
            gallery_category: galleryCategory,
            display_order: parsedOrder !== null ? parsedOrder + idx : undefined,
            is_featured: Boolean(isFeatured),
            show_on_website: Boolean(showOnWebsite),
            publishing_status: publishingStatus,
            linked_product_id: parsedProductId,
          })
        }
      }

      navigate('/admin/gallery')
    } catch (err) {
      // Clean up orphaned S3 uploads on partial failure
      uploadedCleanupIds.forEach((pid) => {
        adminApi.destroyUnattachedImage(pid).catch(() => {})
      })
      setError(getApiErrorMessage(err, 'Failed to save gallery media.'))
    } finally {
      setUploadProgress('')
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="bg-white border border-[#E8DDC8] rounded-2xl p-10 text-center text-sm text-[#77716A] flex flex-col items-center gap-2.5">
        <Loader2 className="w-6 h-6 text-[#C49A4A] animate-spin" />
        <span>Loading gallery form...</span>
      </div>
    )
  }

  const acceptTypes =
    mediaType === 'image'
      ? 'image/jpeg,image/png,image/webp,image/avif'
      : 'video/mp4,video/webm,video/quicktime'

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            to="/admin/gallery"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#77716A] hover:text-[#252525] mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Gallery
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#252525]">
              {isEditing ? 'Edit Gallery Media' : 'Upload Gallery Media'}
            </h1>
            <span className="px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider rounded-full bg-[#FAF5EB] border border-[#E8DDC8] text-[#9A742E]">
              {isEditing ? 'Edit Media' : 'New Media'}
            </span>
          </div>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* 1. Media Information */}
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="border-b border-[#E8DDC8]/60 pb-3">
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#252525]">
              1. Media Information
            </h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Media Title *
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Royal Bridal Haram Showcase"
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Description
              </label>
              <textarea
                rows={3}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description of this showcase photo or video..."
                className="w-full px-3.5 py-2.5 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-2">
                Media Type *
              </label>
              <div className="grid grid-cols-2 gap-3 max-w-sm">
                <button
                  type="button"
                  onClick={() => handleMediaTypeChange('image')}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    mediaType === 'image'
                      ? 'bg-[#FAF5EB] border-[#C49A4A] text-[#9A742E]'
                      : 'bg-white border-[#E8DDC8] text-[#77716A] hover:border-[#C49A4A]/60'
                  }`}
                >
                  <ImageIcon className="w-4 h-4" />
                  <span>Image</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleMediaTypeChange('video')}
                  className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    mediaType === 'video'
                      ? 'bg-[#FAF5EB] border-[#C49A4A] text-[#9A742E]'
                      : 'bg-white border-[#E8DDC8] text-[#77716A] hover:border-[#C49A4A]/60'
                  }`}
                >
                  <Film className="w-4 h-4" />
                  <span>Video</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 2. Upload File */}
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8DDC8]/60 pb-3">
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#252525]">
              2. Upload File
            </h2>
            <span className="text-xs text-[#77716A]">
              {isEditing
                ? '1 file (replace current if needed)'
                : `${mediaEntries.length} / ${MAX_FILES_PER_ENTRY} files selected`}
            </span>
          </div>

          {/* Drag and Drop Area */}
          {(isEditing ? mediaEntries.length === 0 : mediaEntries.length < MAX_FILES_PER_ENTRY) && (
            <div
              onDragOver={(e) => {
                e.preventDefault()
                setDragActive(true)
              }}
              onDragLeave={(e) => {
                e.preventDefault()
                setDragActive(false)
              }}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  fileInputRef.current?.click()
                }
              }}
              className={`border-2 border-dashed rounded-2xl p-7 sm:p-10 text-center transition-colors cursor-pointer ${
                dragActive
                  ? 'border-[#C49A4A] bg-[#FAF5EB]'
                  : 'border-[#E8DDC8] bg-[#FCF9F3]/70 hover:border-[#C49A4A]'
              }`}
            >
              <UploadCloud className="w-10 h-10 text-[#B78B36] mx-auto mb-3" />
              <p className="text-sm font-medium text-[#252525]">
                Drag and drop your {mediaType === 'image' ? 'files' : 'video'} here
              </p>
              <p className="text-xs text-[#9A742E] font-medium mt-1 underline">
                Or browse files from your device
              </p>
              <p className="text-[11px] text-[#77716A] mt-3">
                {mediaType === 'image'
                  ? 'Images: JPG, PNG, WebP, AVIF · Max 4 MB each · Up to 5 images per upload'
                  : 'Videos: MP4, WebM, MOV · Max 20 MB each · Auto-generates preview thumbnail'}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                multiple={!isEditing && mediaType === 'image'}
                accept={acceptTypes}
                onChange={(e) => {
                  processSelectedFiles(e.target.files)
                  e.target.value = ''
                }}
                className="hidden"
              />
            </div>
          )}

          {/* Hidden replace file input */}
          <input
            ref={replaceInputRef}
            type="file"
            accept={acceptTypes}
            onChange={handleReplaceFileSelected}
            className="hidden"
          />

          {fileError && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-800">
              {fileError}
            </div>
          )}

          {/* Pre-save Previews */}
          {mediaEntries.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {mediaEntries.map((entry, idx) => (
                <div
                  key={`${entry.name}-${idx}`}
                  className="border border-[#E8DDC8] rounded-xl overflow-hidden bg-[#FCF9F3] flex flex-col"
                >
                  <div className="relative aspect-[4/5] bg-white overflow-hidden">
                    {entry.mediaType === 'video' ? (
                      <video
                        src={entry.previewUrl}
                        poster={entry.thumbPreviewUrl || undefined}
                        controls
                        muted
                        playsInline
                        preload="metadata"
                        className="w-full h-full object-cover bg-black"
                      />
                    ) : (
                      <img
                        src={entry.previewUrl}
                        alt={entry.name}
                        className="w-full h-full object-cover"
                      />
                    )}
                    <div className="absolute top-2 left-2 flex flex-wrap gap-1 pointer-events-none">
                      <span className="px-2 py-0.5 text-[10px] font-medium uppercase bg-black/75 text-white rounded">
                        {entry.mediaType === 'video' ? 'Video' : 'Image'}
                      </span>
                      {entry.mediaType === 'video' && entry.thumbPreviewUrl && (
                        <span className="px-2 py-0.5 text-[10px] font-medium bg-emerald-700/90 text-white rounded inline-flex items-center gap-1">
                          <Check className="w-2.5 h-2.5" /> Thumbnail ready
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-3 bg-white border-t border-[#E8DDC8]/60 space-y-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-[#252525] truncate">
                        {entry.name}
                      </p>
                      {entry.size > 0 && (
                        <p className="text-[11px] text-[#77716A]">
                          {formatBytes(entry.size)}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleReplaceTrigger(idx)}
                        className="flex-1 min-h-[34px] px-2.5 py-1 inline-flex items-center justify-center gap-1.5 text-xs font-medium text-[#4A433B] bg-[#FCF9F3] border border-[#E8DDC8] rounded-lg hover:border-[#C49A4A] cursor-pointer"
                      >
                        <RefreshCw className="w-3.5 h-3.5 text-[#9A742E]" />
                        <span>Replace</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveEntry(idx)}
                        aria-label="Remove file"
                        className="min-w-[34px] min-h-[34px] p-1.5 inline-flex items-center justify-center text-red-600 bg-red-50/60 border border-red-200 rounded-lg hover:bg-red-50 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 3. Category & Display */}
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
          <div className="border-b border-[#E8DDC8]/60 pb-3">
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#252525]">
              3. Category &amp; Display
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Gallery Category *
              </label>
              <select
                required
                value={galleryCategory}
                onChange={(e) => setGalleryCategory(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A]"
              >
                <option value="">Select category</option>
                {categoryOptions.map((catName) => (
                  <option key={catName} value={catName}>
                    {catName}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Display Order
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={displayOrder}
                onChange={(e) => setDisplayOrder(e.target.value)}
                placeholder="Auto-assigned if left blank"
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5">
                Linked Product (Optional)
              </label>
              <select
                value={linkedProductId}
                onChange={(e) => setLinkedProductId(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A]"
              >
                <option value="">None (Standalone Gallery Media)</option>
                {products.map((prod) => (
                  <option key={prod.id} value={prod.id}>
                    {prod.name}
                    {prod.category?.name ? ` — ${prod.category.name}` : ''}
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-[#77716A] mt-1">
                Connect this showcase item to a product so visitors can view its full details from the gallery.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2 border-t border-[#E8DDC8]/50">
            <label className="inline-flex items-center gap-2.5 text-sm text-[#252525] cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#C6A15B]"
              />
              <span>Featured Media</span>
            </label>

            <label className="inline-flex items-center gap-2.5 text-sm text-[#252525] cursor-pointer">
              <input
                type="checkbox"
                checked={showOnWebsite}
                onChange={(e) => setShowOnWebsite(e.target.checked)}
                className="w-4 h-4 accent-[#C6A15B]"
              />
              <span>Show on Website</span>
            </label>
          </div>
        </div>

        {/* 4. Publishing */}
        <div className="bg-white border border-[#E8DDC8] rounded-2xl p-5 sm:p-6 space-y-4 shadow-2xs">
          <div className="border-b border-[#E8DDC8]/60 pb-3">
            <h2 className="font-serif text-lg sm:text-xl font-semibold text-[#252525]">
              4. Publishing
            </h2>
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-2">
              Publishing Status *
            </label>
            <div className="grid grid-cols-2 gap-3 max-w-sm">
              <label
                className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  publishingStatus === 'published'
                    ? 'bg-emerald-50 border-emerald-400 text-emerald-800'
                    : 'bg-white border-[#E8DDC8] text-[#77716A]'
                }`}
              >
                <input
                  type="radio"
                  name="publishing_status"
                  value="published"
                  checked={publishingStatus === 'published'}
                  onChange={() => setPublishingStatus('published')}
                  className="sr-only"
                />
                <span>Published</span>
              </label>

              <label
                className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer transition-colors ${
                  publishingStatus === 'draft'
                    ? 'bg-neutral-100 border-neutral-400 text-neutral-800'
                    : 'bg-white border-[#E8DDC8] text-[#77716A]'
                }`}
              >
                <input
                  type="radio"
                  name="publishing_status"
                  value="draft"
                  checked={publishingStatus === 'draft'}
                  onChange={() => setPublishingStatus('draft')}
                  className="sr-only"
                />
                <span>Draft</span>
              </label>
            </div>
            <p className="text-[11px] text-[#77716A] mt-2">
              Only items marked as Published with Show on Website enabled appear on the customer gallery.
            </p>
          </div>
        </div>

        {/* Footer Buttons */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-3 pt-1">
          {uploadProgress && (
            <span className="text-xs font-medium text-[#9A742E] sm:mr-auto inline-flex items-center gap-1.5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              {uploadProgress}
            </span>
          )}
          <Link
            to="/admin/gallery"
            className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center bg-white border border-[#E8DDC8] text-sm font-medium text-[#252525] rounded-xl hover:bg-[#FAF5EB]"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-6 py-2.5 inline-flex items-center justify-center gap-2 bg-gradient-to-r from-[#D5AC5C] to-[#A8792E] hover:opacity-95 text-white text-sm font-semibold rounded-xl shadow-xs disabled:opacity-50 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <span>{isEditing ? 'Save Changes' : 'Upload Media'}</span>
            )}
          </button>
        </div>
      </form>
    </div>
  )
}
