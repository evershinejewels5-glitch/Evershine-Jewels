import { formatINR, formatWeightNumber } from '../utils/formatters.js'

/**
 * Clean a phone number into digits-only international format for wa.me links.
 * Defaults bare 10-digit (or leading-0 11-digit) Indian numbers to country code 91.
 */
export function sanitizeWhatsAppNumber(phoneNumber) {
  if (!phoneNumber) return ''
  const digits = String(phoneNumber).replace(/\D/g, '')
  if (!digits) return ''
  if (digits.length === 10) return `91${digits}`
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`
  return digits
}

/**
 * Format a WhatsApp number with a clean country code prefix for display (e.g. +91 9949798420).
 */
export function formatWhatsAppDisplay(phoneNumber) {
  const digits = sanitizeWhatsAppNumber(phoneNumber)
  if (!digits) return ''
  if (digits.startsWith('91') && digits.length === 12) {
    return `+91 ${digits.slice(2)}`
  }
  return `+${digits}`
}

/**
 * Verify a URL is an explicit http:// or https:// web URL before rendering social icons.
 */
export function isValidHttpUrl(url) {
  if (!url || !String(url).trim()) return false
  try {
    const parsed = new URL(String(url).trim())
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Generate the formatted WhatsApp enquiry message for a gold jewellery product.
 * Supports an optional admin-configured template and omits hidden prices completely.
 */
export function generateProductEnquiryMessage(
  product,
  businessName = 'EVERSHINE JEWELS',
  template = ''
) {
  const safeBusinessName = businessName || 'EVERSHINE JEWELS'
  if (!product) {
    return `Hello ${safeBusinessName},\n\nI would like to enquire about your gold jewellery collection.`
  }

  const weightFormatted = formatWeightNumber(product.weight)
  const hasVisiblePrice =
    Boolean(product.show_price) && product.price !== null && product.price !== undefined
  const formattedPrice = hasVisiblePrice ? formatINR(product.price) : ''

  const customTemplate = String(template || '').trim()
  if (customTemplate) {
    const replaced = customTemplate
      .replace(/\{business_name\}/g, safeBusinessName)
      .replace(/\{product_name\}/g, product.name || '')
      .replace(/\{product_code\}/g, product.product_code || '')
      .replace(/\{gold_purity\}/g, product.gold_purity || '')
      .replace(/\{weight\}/g, weightFormatted ? `${weightFormatted} grams` : '')
      .replace(/\{price\}/g, formattedPrice ? `Price: ${formattedPrice}` : '')

    return replaced
      .split('\n')
      .map((line) => line.replace(/[ \t]+$/g, ''))
      .filter((line, idx, arr) => {
        if (line !== '') return true
        return idx > 0 && idx < arr.length - 1 && arr[idx - 1] !== ''
      })
      .join('\n')
      .trim()
  }

  const lines = [
    `Hello ${safeBusinessName},`,
    '',
    'I am interested in the following jewellery product.',
    '',
    `Product Name: ${product.name}`,
  ]

  if (product.category?.name) {
    lines.push('', `Category: ${product.category.name}`)
  }

  if (hasVisiblePrice) {
    lines.push('', `Price: ${formattedPrice}`)
  }

  lines.push('', 'Please share more details about this product.')

  return lines.join('\n')
}

/**
 * Generate a WhatsApp Click-to-Chat URL using encodeURIComponent().
 */
export function generateWhatsAppUrl(phoneNumber, message = '') {
  const digits = sanitizeWhatsAppNumber(phoneNumber)
  if (!digits) return ''
  const base = `https://wa.me/${digits}`
  if (!message) return base
  return `${base}?text=${encodeURIComponent(message)}`
}

/**
 * Open WhatsApp enquiry in a new browser tab/window using dynamic business settings.
 * Prevents enquiry submission if product is unavailable or WhatsApp number is missing.
 */
export function openWhatsAppEnquiry(product, settings) {
  if (product && product.availability !== 'available') {
    return { ok: false, reason: 'unavailable' }
  }
  const phone = settings?.whatsapp_number
  const digits = sanitizeWhatsAppNumber(phone)
  if (!digits) {
    return { ok: false, reason: 'missing_number' }
  }

  const businessName = settings?.business_name || 'EVERSHINE JEWELS'
  const message = generateProductEnquiryMessage(
    product,
    businessName,
    settings?.whatsapp_message_template || ''
  )
  const url = generateWhatsAppUrl(digits, message)

  if (!url) {
    return { ok: false, reason: 'invalid_url' }
  }

  window.open(url, '_blank', 'noopener,noreferrer')
  return { ok: true, url }
}

/**
 * Open a general WhatsApp conversation (for header, footer, or contact page).
 */
export function openGeneralWhatsApp(settings, customMessage) {
  const digits = sanitizeWhatsAppNumber(settings?.whatsapp_number)
  if (!digits) return false
  const businessName = settings?.business_name || 'EVERSHINE JEWELS'
  const message =
    customMessage ||
    `Hello ${businessName},\n\nI would like to enquire about your gold jewellery collections.`
  const url = generateWhatsAppUrl(digits, message)
  if (!url) return false
  window.open(url, '_blank', 'noopener,noreferrer')
  return true
}
