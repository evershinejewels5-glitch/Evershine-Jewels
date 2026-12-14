import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { storefrontApi } from '../services/jewelleryService'

const DEFAULT_SETTINGS = {
  business_name: 'EVERSHINE JEWELS',
  tagline: '',
  established_year: '',
  logo_url: '/images/evershine-logo.png',
  footer_logo_url: '',
  favicon_url: '/images/evershine-logo.png',
  whatsapp_number: '',
  contact_number: '',
  alternate_contact_number: '',
  email: '',
  whatsapp_message_template: '',
  address: '',
  city: '',
  state: '',
  pin_code: '',
  opening_time: '',
  closing_time: '',
  working_days: '',
  weekly_holiday: '',
  business_hours: '',
  primary_color: '#C6A15B',
  secondary_color: '#E5D2A5',
  instagram_url: '',
  facebook_url: '',
  youtube_url: '',
  pinterest_url: '',
  google_maps_url: '',
  homepage_banner_title: 'Elegance That Lasts Forever',
  homepage_banner_description:
    'Discover timeless gold jewellery crafted to make every moment special.',
  homepage_banner_image_url: '/images/samples/hero-banner.jpg',
  homepage_banner_button_text: 'Explore Collection',
  homepage_banner_button_link: '/collections',
  featured_product_ids: [],
  featured_category_ids: [],
  promo_section_title: "Looking for Custom Weights or Today's Gold Quotation?",
  promo_section_description:
    'Connect directly with our showroom team on WhatsApp for design close-ups, pricing details, and personalised bridal appointments.',
  about_title: 'Crafted in Pure Gold, Inspired by Heritage',
  about_story: '',
  website_title: 'EVERSHINE JEWELS | Timeless Gold Jewellery',
  meta_description:
    'Discover timeless gold jewellery crafted to make every moment special. Explore curated necklaces, earrings, bangles, rings, chains, and pendants at EVERSHINE JEWELS.',
  meta_keywords: '',
  social_share_image_url: '',
  search_engine_indexing: true,
}

const SettingsContext = createContext({
  settings: DEFAULT_SETTINGS,
  loading: true,
  refreshSettings: async () => {},
})

function upsertMetaTag(attrKey, attrValue, content) {
  if (typeof document === 'undefined') return
  let el = document.querySelector(`meta[${attrKey}="${attrValue}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attrKey, attrValue)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content || '')
}

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(DEFAULT_SETTINGS)
  const [loading, setLoading] = useState(true)

  const refreshSettings = useCallback(async () => {
    try {
      const data = await storefrontApi.getSettings()
      setSettings((prev) => ({ ...prev, ...data }))
    } catch {
      // Keep graceful defaults if API temporarily unreachable
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshSettings()
  }, [refreshSettings])

  // Apply dynamic SEO metadata, favicon, and theme color tokens whenever settings update
  useEffect(() => {
    if (typeof document === 'undefined') return

    const pageTitle =
      settings.website_title ||
      `${settings.business_name || 'EVERSHINE JEWELS'} | ${
        settings.tagline || 'Timeless Gold Jewellery'
      }`
    document.title = pageTitle

    const iconHref =
      settings.favicon_url || settings.logo_url || '/images/evershine-logo.png'
    let iconLink = document.querySelector('link[rel="icon"]')
    if (!iconLink) {
      iconLink = document.createElement('link')
      iconLink.setAttribute('rel', 'icon')
      document.head.appendChild(iconLink)
    }
    iconLink.setAttribute('href', iconHref)

    upsertMetaTag(
      'name',
      'description',
      settings.meta_description || DEFAULT_SETTINGS.meta_description
    )
    upsertMetaTag('name', 'keywords', settings.meta_keywords || '')
    upsertMetaTag(
      'name',
      'robots',
      settings.search_engine_indexing === false ? 'noindex, nofollow' : 'index, follow'
    )
    upsertMetaTag('property', 'og:title', pageTitle)
    upsertMetaTag(
      'property',
      'og:description',
      settings.meta_description || DEFAULT_SETTINGS.meta_description
    )
    const ogImg =
      settings.social_share_image_url ||
      settings.homepage_banner_image_url ||
      '/images/samples/hero-banner.jpg'
    upsertMetaTag('property', 'og:image', ogImg)

    if (/^#[0-9A-Fa-f]{6}$/.test(settings.primary_color || '')) {
      document.documentElement.style.setProperty(
        '--color-gold-primary',
        settings.primary_color
      )
    }
    if (/^#[0-9A-Fa-f]{6}$/.test(settings.secondary_color || '')) {
      document.documentElement.style.setProperty(
        '--color-gold-light',
        settings.secondary_color
      )
    }
  }, [settings])

  return (
    <SettingsContext.Provider value={{ settings, loading, refreshSettings }}>
      {children}
    </SettingsContext.Provider>
  )
}

export function useSettings() {
  return useContext(SettingsContext)
}
