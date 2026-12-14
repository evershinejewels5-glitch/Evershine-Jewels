/**
 * Format numeric weight cleanly (e.g. 15.000 -> "15", 11.400 -> "11.4").
 */
export function formatWeightNumber(weight) {
  if (weight === null || weight === undefined || Number.isNaN(Number(weight))) {
    return ''
  }
  return String(Number(Number(weight).toFixed(3)))
}

/**
 * Format Indian Rupee price (e.g. 125000 -> "₹1,25,000").
 */
export function formatINR(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return ''
  }
  const num = Number(amount)
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: num % 1 === 0 ? 0 : 2,
  }).format(num)
}

/**
 * Normalize stored image/video URLs (S3, /api/media/* proxy, or sample assets).
 */
export function optimizeImageUrl(url) {
  return url || ''
}

const VIDEO_EXT_PATTERN = /\.(mp4|webm|mov|m4v)(\?|#|$)/i

/**
 * Determine whether a media record or URL represents a video.
 */
export function isVideoMedia(media) {
  if (!media) return false
  if (typeof media === 'string') {
    return VIDEO_EXT_PATTERN.test(media)
  }
  if (media.media_type === 'video') return true
  if (media.media_type === 'image') return false
  return VIDEO_EXT_PATTERN.test(media.image_url || '')
}

/**
 * Pick the best thumbnail media item for product cards (prefer primary image over video).
 */
export function pickCardMedia(images = []) {
  if (!Array.isArray(images) || images.length === 0) return null
  return (
    images.find((m) => m.is_primary && !isVideoMedia(m)) ||
    images.find((m) => !isVideoMedia(m)) ||
    images.find((m) => m.is_primary) ||
    images[0]
  )
}

export function formatTime12h(raw) {
  if (!raw || !String(raw).trim()) return ''
  const trimmed = String(raw).trim()
  const match = /^(\d{2}):(\d{2})$/.exec(trimmed)
  if (!match) return trimmed
  const hours24 = Number(match[1])
  const mins = match[2]
  if (Number.isNaN(hours24) || hours24 > 23) return trimmed
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 || 12
  return `${hours12}:${mins} ${period}`
}

export function composeBusinessHoursString({
  working_days,
  opening_time,
  closing_time,
  weekly_holiday,
} = {}) {
  const days = (working_days || '').trim()
  const openDisp = formatTime12h(opening_time)
  const closeDisp = formatTime12h(closing_time)
  const holiday = (weekly_holiday || '').trim()

  const range = [openDisp, closeDisp].filter(Boolean).join(' – ')
  const base = [days, range].filter(Boolean).join(': ')
  if (holiday && holiday.toLowerCase() !== 'none') {
    return base ? `${base} (Closed ${holiday})` : `Closed ${holiday}`
  }
  return base
}
