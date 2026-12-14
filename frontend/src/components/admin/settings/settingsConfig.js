import {
  MapPin,
  PhoneCall,
  Store,
} from 'lucide-react'

export const DEFAULT_PRIMARY_COLOR = '#C6A15B'
export const DEFAULT_SECONDARY_COLOR = '#E5D2A5'

export const SETTINGS_TABS = [
  {
    id: 'general',
    label: 'General Information',
    shortLabel: 'General Info',
    icon: Store,
    fields: [
      'business_name',
      'tagline',
      'about_story',
      'established_year',
      'logo_url',
      'logo_public_id',
      'favicon_url',
      'favicon_public_id',
      'homepage_banner_image_url',
      'homepage_banner_public_id',
    ],
  },
  {
    id: 'contact',
    label: 'Contact & WhatsApp',
    shortLabel: 'Contact & WA',
    icon: PhoneCall,
    fields: [
      'whatsapp_number',
      'contact_number',
      'alternate_contact_number',
      'email',
      'whatsapp_message_template',
    ],
  },
  {
    id: 'location',
    label: 'Business Location & Hours',
    shortLabel: 'Location & Hours',
    icon: MapPin,
    fields: [
      'address',
      'city',
      'state',
      'pin_code',
      'opening_time',
      'closing_time',
      'working_days',
      'weekly_holiday',
      'business_hours',
    ],
  },
]

export function normalizeSettingsToForm(data = {}) {
  return {
    business_name: data.business_name || '',
    tagline: data.tagline ?? 'Fine Gold Jewellery',
    established_year: data.established_year || '',
    about_title: data.about_title || '',
    about_story: data.about_story || '',

    logo_url: data.logo_url || '',
    logo_public_id: data.logo_public_id || '',
    footer_logo_url: data.footer_logo_url || '',
    footer_logo_public_id: data.footer_logo_public_id || '',
    favicon_url: data.favicon_url || '',
    favicon_public_id: data.favicon_public_id || '',

    whatsapp_number: data.whatsapp_number || '',
    contact_number: data.contact_number || '',
    alternate_contact_number: data.alternate_contact_number || '',
    email: data.email || '',
    whatsapp_message_template: data.whatsapp_message_template || '',

    address: data.address || '',
    city: data.city || '',
    state: data.state || '',
    pin_code: data.pin_code || '',
    google_maps_url: data.google_maps_url || '',
    opening_time: data.opening_time || '',
    closing_time: data.closing_time || '',
    working_days: data.working_days || '',
    weekly_holiday: data.weekly_holiday || '',
    business_hours: data.business_hours || '',

    primary_color: data.primary_color || DEFAULT_PRIMARY_COLOR,
    secondary_color: data.secondary_color || DEFAULT_SECONDARY_COLOR,

    homepage_banner_image_url: data.homepage_banner_image_url || '',
    homepage_banner_public_id: data.homepage_banner_public_id || '',
    homepage_banner_title: data.homepage_banner_title || '',
    homepage_banner_description: data.homepage_banner_description || '',
    homepage_banner_button_text: data.homepage_banner_button_text ?? 'Explore Collection',
    homepage_banner_button_link: data.homepage_banner_button_link ?? '/collections',
    featured_product_ids: Array.isArray(data.featured_product_ids)
      ? data.featured_product_ids
      : [],
    featured_category_ids: Array.isArray(data.featured_category_ids)
      ? data.featured_category_ids
      : [],
    promo_section_title: data.promo_section_title || '',
    promo_section_description: data.promo_section_description || '',

    instagram_url: data.instagram_url || '',
    facebook_url: data.facebook_url || '',
    youtube_url: data.youtube_url || '',
    pinterest_url: data.pinterest_url || '',

    website_title: data.website_title || '',
    meta_description: data.meta_description || '',
    meta_keywords: data.meta_keywords || '',
    social_share_image_url: data.social_share_image_url || '',
    social_share_image_public_id: data.social_share_image_public_id || '',
    search_engine_indexing:
      typeof data.search_engine_indexing === 'boolean' ? data.search_engine_indexing : true,
  }
}

export function isTabDirty(form, savedForm, tabId) {
  const tab = SETTINGS_TABS.find((t) => t.id === tabId)
  if (!tab) return false
  return tab.fields.some((field) => {
    const a = form[field]
    const b = savedForm[field]
    if (Array.isArray(a) || Array.isArray(b)) {
      return JSON.stringify(a || []) !== JSON.stringify(b || [])
    }
    return a !== b
  })
}

export function pickTabPayload(form, tabId) {
  const tab = SETTINGS_TABS.find((t) => t.id === tabId)
  if (!tab) return {}
  const payload = {}
  for (const field of tab.fields) {
    payload[field] = form[field]
  }
  return payload
}

export { formatTime12h, composeBusinessHoursString } from '../../../utils/formatters'

export function validateTabForm(form, tabId) {
  if (tabId === 'general') {
    if (!form.business_name.trim() || form.business_name.trim().length < 2) {
      return 'Business Name must be at least 2 characters.'
    }
    if (form.established_year.trim() && !/^\d{4}$/.test(form.established_year.trim())) {
      return 'Established Year must be a valid 4-digit year (e.g. 2020).'
    }
  }

  if (tabId === 'contact') {
    if (form.email.trim() && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email.trim())) {
      return 'Please enter a valid Business Email address.'
    }
  }

  return ''
}
