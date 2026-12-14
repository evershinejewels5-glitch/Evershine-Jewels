import { useLocation, useNavigate } from 'react-router-dom'
import {
  Clock,
  ExternalLink,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Youtube,
} from 'lucide-react'
import { useSettings } from '../../contexts/SettingsContext'
import {
  formatWhatsAppDisplay,
  isValidHttpUrl,
  openGeneralWhatsApp,
  sanitizeWhatsAppNumber,
} from '../../services/whatsappService'
import { composeBusinessHoursString, optimizeImageUrl } from '../../utils/formatters'
import { navigateToSection } from '../../utils/sectionNavigation'

function PinterestIcon({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12.017 2C6.486 2 2 6.486 2 12.017c0 4.242 2.636 7.868 6.357 9.33-.088-.792-.167-2.008.035-2.874.183-.784 1.181-5.004 1.181-5.004s-.301-.603-.301-1.495c0-1.4.812-2.445 1.823-2.445.86 0 1.275.646 1.275 1.42 0 .865-.55 2.159-.835 3.357-.238 1.005.504 1.824 1.495 1.824 1.795 0 3.175-1.893 3.175-4.624 0-2.418-1.737-4.108-4.219-4.108-2.874 0-4.561 2.156-4.561 4.383 0 .868.334 1.8.751 2.307a.3.3 0 0 1 .07.289c-.077.319-.248 1.005-.282 1.145-.044.185-.147.224-.34.135-1.268-.59-2.061-2.442-2.061-3.93 0-3.2 2.326-6.139 6.705-6.139 3.52 0 6.256 2.509 6.256 5.86 0 3.497-2.205 6.312-5.266 6.312-1.028 0-1.995-.534-2.326-1.165l-.633 2.412c-.229.882-.847 1.988-1.261 2.662.95.294 1.958.452 3.005.452 5.531 0 10.017-4.486 10.017-10.017C22.034 6.486 17.548 2 12.017 2Z" />
    </svg>
  )
}

function formatFooterSummary(rawText) {
  if (!rawText) return ''
  const plain = String(rawText)
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/^\s*•\s*/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
  if (plain.length <= 120) return plain
  return `${plain.slice(0, 117).trimEnd()}...`
}

export default function Footer() {
  const { settings } = useSettings()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const whatsappDigits = sanitizeWhatsAppNumber(settings?.whatsapp_number)
  const whatsappDisplay = formatWhatsAppDisplay(settings?.whatsapp_number)
  const businessName = (settings?.business_name || '').trim()
  const footerLogo = optimizeImageUrl(
    settings?.footer_logo_url || settings?.logo_url || ''
  )
  const currentYear = new Date().getFullYear()

  const brandSummary = formatFooterSummary(
    settings?.about_story || settings?.meta_description || ''
  )

  const cityStatePin = [
    settings?.city,
    settings?.state,
    settings?.pin_code,
  ]
    .filter(Boolean)
    .join(', ')
  const fullAddress = [settings?.address, cityStatePin].filter(Boolean).join(', ')
  const hasGoogleMaps = isValidHttpUrl(settings?.google_maps_url)

  const hoursDisplay =
    (settings?.business_hours || '').trim() ||
    composeBusinessHoursString(settings || {})

  const hasShowroomContact = Boolean(
    fullAddress ||
    hasGoogleMaps ||
    settings?.contact_number ||
    settings?.email ||
    settings?.whatsapp_number
  )

  return (
    <footer className="bg-[#252525] text-white mt-auto border-t border-[var(--color-gold-primary)]/35">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7 sm:py-9">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {/* Brand Column */}
          <div className="space-y-2.5">
            {(footerLogo || businessName || settings?.tagline || settings?.established_year) && (
              <div className="flex items-center gap-2.5">
                {footerLogo && (
                  <img
                    src={footerLogo}
                    alt={businessName || 'Store logo'}
                    className="h-10 w-10 object-cover rounded-lg border border-[var(--color-gold-primary)]/50 shrink-0"
                  />
                )}
                <div>
                  {businessName && (
                    <span className="font-serif text-base sm:text-lg font-semibold tracking-[0.14em] text-[var(--color-gold-light)] uppercase block">
                      {businessName}
                    </span>
                  )}
                  {(settings?.tagline || settings?.established_year) && (
                    <span className="text-[11px] text-neutral-400 tracking-wide">
                      {[
                        settings?.tagline,
                        settings?.established_year ? `Est. ${settings.established_year}` : '',
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  )}
                </div>
              </div>
            )}
            {brandSummary && (
              <p className="text-xs text-neutral-300 leading-relaxed max-w-xs">
                {brandSummary}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {isValidHttpUrl(settings?.instagram_url) && (
                <a
                  href={settings.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="w-10 h-10 rounded-full border border-neutral-600 flex items-center justify-center text-neutral-300 hover:border-[var(--color-gold-primary)] hover:text-[var(--color-gold-light)] transition-colors"
                >
                  <Instagram className="w-4 h-4" />
                </a>
              )}
              {isValidHttpUrl(settings?.facebook_url) && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="w-10 h-10 rounded-full border border-neutral-600 flex items-center justify-center text-neutral-300 hover:border-[var(--color-gold-primary)] hover:text-[var(--color-gold-light)] transition-colors"
                >
                  <Facebook className="w-4 h-4" />
                </a>
              )}
              {isValidHttpUrl(settings?.youtube_url) && (
                <a
                  href={settings.youtube_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  className="w-10 h-10 rounded-full border border-neutral-600 flex items-center justify-center text-neutral-300 hover:border-[var(--color-gold-primary)] hover:text-[var(--color-gold-light)] transition-colors"
                >
                  <Youtube className="w-4 h-4" />
                </a>
              )}
              {isValidHttpUrl(settings?.pinterest_url) && (
                <a
                  href={settings.pinterest_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Pinterest"
                  className="w-10 h-10 rounded-full border border-neutral-600 flex items-center justify-center text-neutral-300 hover:border-[var(--color-gold-primary)] hover:text-[var(--color-gold-light)] transition-colors"
                >
                  <PinterestIcon className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h4 className="font-serif text-base font-medium text-[var(--color-gold-light)] mb-2.5 tracking-wide">
              Explore
            </h4>
            <ul className="space-y-1.5 text-xs sm:text-sm text-neutral-300">
              {[
                { label: 'Home', sectionId: 'home' },
                { label: 'Collections', sectionId: 'collections' },
                { label: 'About Us', sectionId: 'about' },
                { label: 'Contact Us', sectionId: 'contact' },
              ].map((item) => (
                <li key={item.sectionId}>
                  <button
                    type="button"
                    onClick={() => navigateToSection(item.sectionId, { navigate, pathname })}
                    className="hover:text-[var(--color-gold-light)] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Details */}
          <div>
            <h4 className="font-serif text-base font-medium text-[var(--color-gold-light)] mb-2.5 tracking-wide">
            Contact Details
            </h4>
            {hasShowroomContact && (
              <ul className="space-y-2 text-xs sm:text-sm text-neutral-300">
                {(fullAddress || hasGoogleMaps) && (
                  <li className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 text-[var(--color-gold-primary)] shrink-0 mt-0.5" />
                    <div className="space-y-1 leading-relaxed">
                      {fullAddress && <p>{fullAddress}</p>}
                      {hasGoogleMaps && (
                        <a
                          href={settings.google_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[var(--color-gold-light)] hover:underline"
                        >
                          <span></span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </li>
                )}
                {settings?.contact_number && (
                  <li className="flex items-center gap-2.5">
                    <Phone className="w-4 h-4 text-[var(--color-gold-primary)] shrink-0" />
                    <a
                      href={`tel:${settings.contact_number.replace(/[^\d+]/g, '')}`}
                      className="hover:text-[var(--color-gold-light)] transition-colors"
                    >
                      {settings.contact_number}
                    </a>
                  </li>
                )}
                {settings?.email && (
                  <li className="flex items-center gap-2.5">
                    <Mail className="w-4 h-4 text-[var(--color-gold-primary)] shrink-0" />
                    <a
                      href={`mailto:${settings.email}`}
                      className="hover:text-[var(--color-gold-light)] transition-colors truncate"
                    >
                      {settings.email}
                    </a>
                  </li>
                )}
                {settings?.whatsapp_number && (
                  <li className="flex items-center gap-2.5">
                    <MessageCircle className="w-4 h-4 text-[var(--color-gold-primary)] shrink-0" />
                    {whatsappDigits ? (
                      <button
                        type="button"
                        onClick={() => openGeneralWhatsApp(settings)}
                        className="hover:text-[var(--color-gold-light)] transition-colors cursor-pointer text-left"
                      >
                        WhatsApp: {whatsappDisplay}
                      </button>
                    ) : (
                      <span>WhatsApp: {settings.whatsapp_number}</span>
                    )}
                  </li>
                )}
              </ul>
            )}
          </div>

          {/* Hours & Quick Enquiry */}
          <div>
            <h4 className="font-serif text-base font-medium text-[var(--color-gold-light)] mb-2.5 tracking-wide">
              Business Hours
            </h4>
            <div className="space-y-3 text-xs sm:text-sm text-neutral-300">
              {hoursDisplay && (
                <div className="flex items-start gap-2.5">
                  <Clock className="w-4 h-4 text-[var(--color-gold-primary)] shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{hoursDisplay}</span>
                </div>
              )}

              {whatsappDigits && (
                <button
                  type="button"
                  onClick={() => openGeneralWhatsApp(settings)}
                  style={{ backgroundColor: 'var(--color-gold-primary)' }}
                  className="w-full min-h-[38px] inline-flex items-center justify-center gap-2 px-4 py-2 text-[#252525] text-xs sm:text-sm font-medium rounded-lg hover:opacity-90 transition-opacity cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" />
                  Enquire on WhatsApp
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-neutral-800 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-400">
          <p>
            © {currentYear}
            {businessName ? ` ${businessName}` : ''}. All rights reserved.
          </p>
          {settings?.tagline && <p>{settings.tagline}</p>}
        </div>
      </div>
    </footer>
  )
}
