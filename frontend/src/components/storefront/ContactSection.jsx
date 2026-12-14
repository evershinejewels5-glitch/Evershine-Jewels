import { useState } from 'react'
import {
  Clock,
  ExternalLink,
  Facebook,
  Globe,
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
  generateWhatsAppUrl,
  isValidHttpUrl,
  sanitizeWhatsAppNumber,
} from '../../services/whatsappService'
import { composeBusinessHoursString } from '../../utils/formatters'

export default function ContactSection() {
  const { settings } = useSettings()
  const [customerName, setCustomerName] = useState('')
  const [customerNumber, setCustomerNumber] = useState('')
  const [enquiryNote, setEnquiryNote] = useState('')
  const [formNotice, setFormNotice] = useState('')

  const businessName = settings?.business_name || 'EVERSHINE JEWELS'
  const whatsappDigits = sanitizeWhatsAppNumber(settings?.whatsapp_number)
  const whatsappDisplay = formatWhatsAppDisplay(settings?.whatsapp_number)
  const fullAddress = [
    settings?.address,
    [settings?.city, settings?.state, settings?.pin_code].filter(Boolean).join(', '),
  ]
    .filter(Boolean)
    .join(', ')
  const hoursDisplay =
    (settings?.business_hours || '').trim() || composeBusinessHoursString(settings || {})

  const handleQuickEnquiry = (e) => {
    e.preventDefault()
    setFormNotice('')
    if (!whatsappDigits) {
      setFormNotice(
        'WhatsApp number is not configured yet. Please update it in Admin Settings.'
      )
      return
    }
    const greeting = `Hello ${businessName},`
    const fromLine = customerName.trim() ? `My name is ${customerName.trim()}.` : ''
    const phoneLine = customerNumber.trim() ? `Phone: ${customerNumber.trim()}` : ''
    const body =
      enquiryNote.trim() || 'I would like to enquire about your gold jewellery collection.'
    const fullMessage = [greeting, fromLine, phoneLine, body].filter(Boolean).join('\n\n')
    const url = generateWhatsAppUrl(whatsappDigits, fullMessage)
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <section id="contact" className="scroll-mt-16 py-8 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="border-b border-[#E5D2A5]/70 pb-4 mb-6 sm:mb-9">
          <h2 className="font-serif text-2xl sm:text-4xl font-semibold text-[#252525]">
            Contact {businessName}
          </h2>
          <p className="text-sm sm:text-base text-[#777777] mt-2 max-w-2xl">
            Reach out directly on WhatsApp for design enquiries and custom orders.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
          {/* Showroom Details Card */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-[#E5D2A5]/70 rounded-2xl p-6 sm:p-8 space-y-6 h-full">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#9A742E] mb-1">
                  Contact Details
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#252525]">
                  {businessName}
                </h3>
              </div>

              <div className="space-y-4 text-sm sm:text-base">
                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center shrink-0">
                    <MapPin className="w-5 h-5 text-[#C6A15B]" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#777777] mb-0.5">
                      Shop Address
                    </p>
                    <p className="text-[#252525] leading-relaxed">
                      {fullAddress || 'Address to be configured in Admin Settings.'}
                    </p>
                    {isValidHttpUrl(settings?.google_maps_url) && (
                      <a
                        href={settings.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 mt-2 text-xs font-medium text-[#9A742E] hover:underline"
                      >
                        Open in Google Maps
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center shrink-0">
                    <Phone className="w-5 h-5 text-[#C6A15B]" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs uppercase tracking-wider text-[#777777]">
                      Contact Number
                    </p>
                    {settings?.contact_number ? (
                      <a
                        href={`tel:${settings.contact_number.replace(/[^\d+]/g, '')}`}
                        className="block text-[#252525] hover:text-[#9A742E] underline-offset-4 hover:underline"
                      >
                        {settings.contact_number}
                      </a>
                    ) : (
                      <p className="text-[#252525]">Not configured yet</p>
                    )}
                  </div>
                </div>

                {settings?.email && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center shrink-0">
                      <Mail className="w-5 h-5 text-[#C6A15B]" />
                    </div>
                    <div>
                      <p className="text-xs uppercase tracking-wider text-[#777777] mb-0.5">
                        Email Address
                      </p>
                      <a
                        href={`mailto:${settings.email}`}
                        className="text-[#252525] hover:text-[#9A742E] underline-offset-4 hover:underline"
                      >
                        {settings.email}
                      </a>
                    </div>
                  </div>
                )}

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center shrink-0">
                    <MessageCircle className="w-5 h-5 text-[#C6A15B]" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#777777] mb-0.5">
                      WhatsApp Number
                    </p>
                    <p className="text-[#252525]">
                      {whatsappDisplay || 'Not configured yet'}
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center shrink-0">
                    <Clock className="w-5 h-5 text-[#C6A15B]" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-wider text-[#777777] mb-0.5">
                      Business Timings
                    </p>
                    <p className="text-[#252525]">
                      {hoursDisplay || 'Timings to be updated in Admin Settings.'}
                    </p>
                  </div>
                </div>
              </div>

              {(isValidHttpUrl(settings?.instagram_url) ||
                isValidHttpUrl(settings?.facebook_url) ||
                isValidHttpUrl(settings?.youtube_url) ||
                isValidHttpUrl(settings?.pinterest_url)) && (
                  <div className="pt-4 border-t border-[#E5D2A5]/60 flex flex-wrap items-center gap-3">
                    {isValidHttpUrl(settings?.instagram_url) && (
                      <a
                        href={settings.instagram_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 bg-[#F8F5EF] border border-[#E5D2A5] rounded-lg text-xs font-medium text-[#252525] hover:border-[#C6A15B]"
                      >
                        <Instagram className="w-4 h-4 text-[#C6A15B]" />
                        Instagram
                      </a>
                    )}
                    {isValidHttpUrl(settings?.facebook_url) && (
                      <a
                        href={settings.facebook_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 bg-[#F8F5EF] border border-[#E5D2A5] rounded-lg text-xs font-medium text-[#252525] hover:border-[#C6A15B]"
                      >
                        <Facebook className="w-4 h-4 text-[#C6A15B]" />
                        Facebook
                      </a>
                    )}
                    {isValidHttpUrl(settings?.youtube_url) && (
                      <a
                        href={settings.youtube_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 bg-[#F8F5EF] border border-[#E5D2A5] rounded-lg text-xs font-medium text-[#252525] hover:border-[#C6A15B]"
                      >
                        <Youtube className="w-4 h-4 text-[#C6A15B]" />
                        YouTube
                      </a>
                    )}
                    {isValidHttpUrl(settings?.pinterest_url) && (
                      <a
                        href={settings.pinterest_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 bg-[#F8F5EF] border border-[#E5D2A5] rounded-lg text-xs font-medium text-[#252525] hover:border-[#C6A15B]"
                      >
                        <Globe className="w-4 h-4 text-[#C6A15B]" />
                        Pinterest
                      </a>
                    )}
                  </div>
                )}
            </div>
          </div>

          {/* Direct WhatsApp Consultation Box */}
          <div className="lg:col-span-6">
            <div className="bg-white border border-[#E5D2A5]/70 rounded-2xl p-6 sm:p-8 space-y-5 h-full">
              <div>
                <p className="text-xs uppercase tracking-[0.2em] text-[#9A742E] mb-1">
                  Instant Consultation
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[#252525]">
                  Send a WhatsApp Enquiry
                </h3>
                <p className="text-sm text-[#777777] mt-1">
                  Compose your message below and open it directly in WhatsApp.
                </p>
              </div>

              <form onSubmit={handleQuickEnquiry} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-name"
                      className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5"
                    >
                      Your Name (Optional)
                    </label>
                    <input
                      id="contact-name"
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Enter your name"
                      className="w-full min-h-[48px] px-4 py-2.5 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-xl sm:rounded-lg text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C6A15B]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="contact-number"
                      className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5"
                    >
                      Phone Number
                    </label>
                    <input
                      id="contact-number"
                      type="tel"
                      value={customerNumber}
                      onChange={(e) => setCustomerNumber(e.target.value)}
                      placeholder="Enter your phone number"
                      className="w-full min-h-[48px] px-4 py-2.5 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-xl sm:rounded-lg text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C6A15B]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-xs font-medium uppercase tracking-wider text-[#555555] mb-1.5"
                  >
                    What are you looking for?
                  </label>
                  <textarea
                    id="contact-message"
                    rows={4}
                    value={enquiryNote}
                    onChange={(e) => setEnquiryNote(e.target.value)}
                    placeholder="E.g. Bridal gold bangles, necklace designs, or showroom appointment..."
                    className="w-full px-4 py-3 bg-[#F8F5EF]/50 border border-[#E5D2A5] rounded-xl sm:rounded-lg text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C6A15B]"
                  />
                </div>

                {formNotice && (
                  <p className="text-xs sm:text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
                    {formNotice}
                  </p>
                )}

                <button
                  type="submit"
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#252525] text-white text-sm font-medium rounded-lg hover:bg-[#3a3a3a] transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4 text-[#E5D2A5]" />
                  Send Message
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
