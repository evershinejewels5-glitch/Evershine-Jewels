import { RotateCcw, Trash2, Upload } from 'lucide-react'
import { optimizeImageUrl } from '../../../utils/formatters'

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/x-icon',
  'image/vnd.microsoft.icon',
])
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024

export function FieldLabel({ label, required = false, hint }) {
  return (
    <div className="flex items-baseline justify-between gap-2 mb-1.5">
      <label className="block text-xs font-semibold tracking-wide text-[#3D352C]">
        {label}
        {required && <span className="text-red-600 ml-0.5">*</span>}
      </label>
      {hint && <span className="text-[11px] text-[#77716A]">{hint}</span>}
    </div>
  )
}

export function FieldInput({
  icon: Icon,
  label,
  required = false,
  hint,
  className = '',
  ...props
}) {
  return (
    <div>
      {label && <FieldLabel label={label} required={required} hint={hint} />}
      <div className="relative flex items-center">
        {Icon && (
          <Icon
            className="w-4 h-4 text-[#9A742E] absolute left-3.5 pointer-events-none shrink-0"
            strokeWidth={1.75}
          />
        )}
        <input
          {...props}
          className={`w-full min-h-[44px] ${
            Icon ? 'pl-10' : 'pl-3.5'
          } pr-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] placeholder:text-[#9D9386] focus:outline-none focus:border-[#C49A4A] focus:bg-white transition-colors ${className}`}
        />
      </div>
    </div>
  )
}

export function ColorPickerField({ label, value, defaultHex, onChange }) {
  const safeColor = /^#[0-9A-Fa-f]{6}$/.test(value || '') ? value : defaultHex

  return (
    <div>
      <FieldLabel label={label} />
      <div className="flex items-center gap-2.5">
        <label className="relative w-12 h-11 rounded-xl border border-[#E8DDC8] overflow-hidden shrink-0 cursor-pointer shadow-xs">
          <input
            type="color"
            value={safeColor}
            onChange={(e) => onChange(e.target.value.toUpperCase())}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            aria-label={`${label} color picker`}
          />
          <span
            className="block w-full h-full"
            style={{ backgroundColor: safeColor }}
          />
        </label>
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          placeholder={defaultHex}
          maxLength={7}
          className="flex-1 min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm font-mono uppercase text-[#252525] focus:outline-none focus:border-[#C49A4A] focus:bg-white"
        />
        <button
          type="button"
          onClick={() => onChange(defaultHex)}
          title={`Reset to default (${defaultHex})`}
          className="min-h-[44px] px-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#77716A] hover:text-[#252525] bg-[#FAF5EB] border border-[#E8DDC8] rounded-xl hover:border-[#C49A4A] transition-colors cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Default</span>
        </button>
      </div>
    </div>
  )
}

export function ImageUploadCard({
  label,
  buttonLabel = 'Change Image',
  recommendedText,
  imageUrl,
  fallbackUrl,
  uploading = false,
  compactSquare = false,
  bannerPreview = false,
  onUploadFile,
  onUrlChange,
  onValidationError,
  allowIco = false,
  disabled = false,
}) {
  const previewSrc = imageUrl || fallbackUrl

  const handleFileChange = (e) => {
    if (disabled) return
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    const mime = (file.type || '').toLowerCase()
    if (mime && !ALLOWED_IMAGE_TYPES.has(mime)) {
      onValidationError?.(
        allowIco
          ? 'Unsupported file type. Use PNG, JPEG, WebP, AVIF, or ICO.'
          : 'Unsupported file type. Use PNG, JPEG, WebP, or AVIF.'
      )
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      onValidationError?.('Selected image exceeds the 4 MB upload limit.')
      return
    }
    onUploadFile?.(file)
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold tracking-wide text-[#3D352C]">
          {label}
        </span>
        <div className="flex items-center gap-1.5">
          {imageUrl && !disabled && (
            <button
              type="button"
              onClick={() => onUrlChange('', '')}
              className="text-[11px] text-[#77716A] hover:text-red-600 inline-flex items-center gap-1 px-1.5 py-0.5 rounded cursor-pointer"
              title="Clear custom image"
            >
              <Trash2 className="w-3 h-3" />
              Remove
            </button>
          )}
        </div>
      </div>

      {compactSquare ? (
        <div className="flex items-center gap-3.5">
          <div className="w-16 h-16 rounded-xl bg-[#FCF9F3] border border-[#E8DDC8] flex items-center justify-center p-2 shrink-0 overflow-hidden">
            {previewSrc ? (
              <img
                src={optimizeImageUrl(previewSrc, 200)}
                alt={label}
                className="w-full h-full object-contain rounded"
              />
            ) : (
              <span className="text-[10px] text-[#9D9386]">No icon</span>
            )}
          </div>
          <div className="flex-1 min-w-0 space-y-1.5">
            <label
              className={`min-h-[42px] w-full px-4 py-2 inline-flex items-center justify-center gap-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-xs font-medium text-[#252525] transition-colors ${
                disabled || uploading
                  ? 'opacity-55 cursor-not-allowed pointer-events-none'
                  : 'hover:border-[#C49A4A] cursor-pointer'
              }`}
            >
              <Upload className="w-3.5 h-3.5 text-[#9A742E]" />
              {uploading ? 'Uploading...' : buttonLabel}
              <input
                type="file"
                accept={
                  allowIco
                    ? 'image/jpeg,image/png,image/webp,image/avif,image/x-icon,.ico'
                    : 'image/jpeg,image/png,image/webp,image/avif'
                }
                onChange={handleFileChange}
                disabled={disabled || uploading}
                className="hidden"
              />
            </label>
            {recommendedText && (
              <p className="text-[11px] text-[#8A8075]">{recommendedText}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <div
            className={`w-full rounded-xl bg-[#FCF9F3] border border-[#E8DDC8] flex items-center justify-center overflow-hidden ${
              bannerPreview ? 'aspect-[16/8] sm:aspect-[16/7]' : 'h-28 p-3'
            }`}
          >
            {previewSrc ? (
              <img
                src={optimizeImageUrl(previewSrc, bannerPreview ? 900 : 400)}
                alt={label}
                className={
                  bannerPreview
                    ? 'w-full h-full object-cover'
                    : 'max-h-full max-w-full object-contain rounded'
                }
              />
            ) : (
              <span className="text-xs text-[#9D9386]">No image configured</span>
            )}
          </div>

          <label
            className={`min-h-[42px] w-full px-4 py-2 inline-flex items-center justify-center gap-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-xs font-medium text-[#252525] transition-colors ${
              disabled || uploading
                ? 'opacity-55 cursor-not-allowed pointer-events-none'
                : 'hover:border-[#C49A4A] cursor-pointer'
            }`}
          >
            <Upload className="w-3.5 h-3.5 text-[#9A742E]" />
            {uploading ? 'Uploading...' : buttonLabel}
            <input
              type="file"
              accept={
                allowIco
                  ? 'image/jpeg,image/png,image/webp,image/avif,image/x-icon,.ico'
                  : 'image/jpeg,image/png,image/webp,image/avif'
              }
              onChange={handleFileChange}
              disabled={disabled || uploading}
              className="hidden"
            />
          </label>
          {recommendedText && (
            <p className="text-[11px] text-[#8A8075] text-center">{recommendedText}</p>
          )}
        </div>
      )}
    </div>
  )
}
