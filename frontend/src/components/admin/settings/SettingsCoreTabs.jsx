import { useEffect, useRef, useState } from 'react'
import {
  Building2,
  Calendar,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PhoneCall,
  Store,
  Tag,
} from 'lucide-react'
import { adminApi } from '../../../services/jewelleryService'
import { sanitizeWhatsAppNumber } from '../../../services/whatsappService'
import {
  FieldInput,
  FieldLabel,
  ImageUploadCard,
} from './SettingsFieldPrimitives'
import {
  composeBusinessHoursString,
} from './settingsConfig'

function TabSectionHeader({ icon: Icon, title, subtitle, action }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 pb-4 mb-5 border-b border-[#E8DDC8]/80">
      <div className="flex items-start gap-3 min-w-0">
        <div className="w-10 h-10 rounded-xl bg-[#FAF5EB] border border-[#E8DDC8] flex items-center justify-center shrink-0">
          <Icon className="w-5 h-5 text-[#B78B36]" strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#252525] leading-tight">
            {title}
          </h2>
          <p className="text-xs sm:text-sm text-[#77716A] mt-0.5">{subtitle}</p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function GeneralTab({
  form,
  onChange,
  uploadingKey,
  onUpload,
  onError,
  isEditing = false,
  headerAction = null,
}) {
  return (
    <div>
      <TabSectionHeader
        icon={Store}
        title="Business Information"
        subtitle="Update your business details and brand information"
        action={headerAction}
      />

      <fieldset disabled={!isEditing} className="min-w-0 border-0 p-0 m-0">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-7">
        {/* Left Section - Business Info */}
        <div className="md:col-span-7 space-y-4">
          <FieldInput
            icon={Store}
            label="Business Name"
            required
            value={form.business_name}
            onChange={(e) => onChange('business_name', e.target.value)}
            placeholder="EVERSHINE JEWELS"
          />

          <FieldInput
            icon={Tag}
            label="Tagline"
            value={form.tagline}
            onChange={(e) => onChange('tagline', e.target.value)}
            placeholder="Fine Gold Jewellery"
          />

          <div>
            <FieldLabel label="About Business" />
            <textarea
              rows={5}
              value={form.about_story}
              onChange={(e) => onChange('about_story', e.target.value)}
              placeholder="Discover timeless gold jewellery crafted to make every moment special."
              className="w-full px-3.5 py-2.5 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] placeholder:text-[#9D9386] focus:outline-none focus:border-[#C49A4A] focus:bg-white transition-colors resize-y"
            />
          </div>

          <FieldInput
            icon={Calendar}
            label="Established Year"
            value={form.established_year}
            onChange={(e) => onChange('established_year', e.target.value)}
            placeholder="2020"
            maxLength={4}
            inputMode="numeric"
          />
        </div>

        {/* Right Section - Branding Previews */}
        <div className="md:col-span-5 space-y-5 md:border-l md:border-[#E8DDC8]/70 md:pl-6">
          <ImageUploadCard
            label="Business Logo"
            buttonLabel="Change Logo"
            recommendedText="Recommended size: 200×80px or square PNG"
            imageUrl={form.logo_url}
            fallbackUrl="/images/evershine-logo.png"
            uploading={uploadingKey === 'logo'}
            disabled={!isEditing}
            onUploadFile={(file) => onUpload('logo', file)}
            onUrlChange={(url, pid) => {
              onChange('logo_url', url)
              onChange('logo_public_id', pid)
            }}
            onValidationError={onError}
          />

          <div className="pt-4 border-t border-[#E8DDC8]/70">
            <ImageUploadCard
              label="Favicon"
              buttonLabel="Change Favicon"
              recommendedText="Recommended size: 32×32px (PNG or ICO)"
              imageUrl={form.favicon_url}
              fallbackUrl="/images/evershine-logo.png"
              uploading={uploadingKey === 'favicon'}
              compactSquare
              allowIco
              disabled={!isEditing}
              onUploadFile={(file) => onUpload('favicon', file)}
              onUrlChange={(url, pid) => {
                onChange('favicon_url', url)
                onChange('favicon_public_id', pid)
              }}
              onValidationError={onError}
            />
          </div>

          <div className="pt-4 border-t border-[#E8DDC8]/70">
            <ImageUploadCard
              label="Header Image"
              buttonLabel="Change Header Image"
              recommendedText="Shown as the homepage hero banner on the customer site"
              imageUrl={form.homepage_banner_image_url}
              fallbackUrl="/images/samples/hero-banner.jpg"
              uploading={uploadingKey === 'homepage_banner'}
              bannerPreview
              disabled={!isEditing}
              onUploadFile={(file) => onUpload('homepage_banner', file)}
              onUrlChange={(url, pid) => {
                onChange('homepage_banner_image_url', url)
                onChange('homepage_banner_public_id', pid)
              }}
              onValidationError={onError}
            />
          </div>
        </div>
      </div>
      </fieldset>
    </div>
  )
}

const WA_TEMPLATE_VARS = [
  '{business_name}',
  '{product_name}',
  '{product_code}',
  '{gold_purity}',
  '{weight}',
  '{price}',
]

export function ContactTab({ form, onChange, isEditing = false, headerAction = null }) {
  const waDigits = sanitizeWhatsAppNumber(form.whatsapp_number)
  const tplRef = useRef(null)

  const insertPlaceholder = (token) => {
    if (!isEditing) return
    const el = tplRef.current
    const current = form.whatsapp_message_template || ''
    if (!el) {
      onChange('whatsapp_message_template', `${current} ${token}`.trim())
      return
    }
    const start = el.selectionStart ?? current.length
    const end = el.selectionEnd ?? current.length
    const next = current.slice(0, start) + token + current.slice(end)
    onChange('whatsapp_message_template', next)
    requestAnimationFrame(() => {
      el.focus()
      const pos = start + token.length
      el.setSelectionRange(pos, pos)
    })
  }

  return (
    <div>
      <TabSectionHeader
        icon={PhoneCall}
        title="Contact & WhatsApp"
        subtitle="Configure showroom numbers, email, and dynamic product enquiry messages"
        action={headerAction}
      />

      <fieldset disabled={!isEditing} className="min-w-0 border-0 p-0 m-0">
      <div className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <FieldInput
              icon={MessageCircle}
              label="WhatsApp Number (with country code)"
              value={form.whatsapp_number}
              onChange={(e) => onChange('whatsapp_number', e.target.value)}
              placeholder="e.g. +91 987654****"
            />
            <p className="text-[11px] text-[#77716A] mt-1.5">
              Used dynamically across all product & showroom WhatsApp links:{' '}
              <span className="font-mono text-[#9A742E]">
                {waDigits ? `https://wa.me/${waDigits}` : 'Not configured'}
              </span>
            </p>
          </div>

          <FieldInput
            icon={Mail}
            type="email"
            label="Business Email"
            value={form.email}
            onChange={(e) => onChange('email', e.target.value)}
            placeholder="care@evershinejewels.com"
          />

          <div className="sm:col-span-2">
            <FieldInput
              icon={Phone}
              label="Primary Contact Number"
              value={form.contact_number}
              onChange={(e) => onChange('contact_number', e.target.value)}
              placeholder="+91 98765 43210"
            />
          </div>
        </div>

        <div>
          <FieldLabel
            label="WhatsApp Enquiry Message Template (Optional)"
            hint="Leave blank to use default luxury template"
          />
          <textarea
            ref={tplRef}
            rows={5}
            value={form.whatsapp_message_template}
            onChange={(e) => onChange('whatsapp_message_template', e.target.value)}
            placeholder={`Hello {business_name},\n\nI am interested in {product_name} ({product_code}).\nPurity: {gold_purity} | Weight: {weight}\n{price}\n\nPlease share more details.`}
            className="w-full px-3.5 py-2.5 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] placeholder:text-[#9D9386] focus:outline-none focus:border-[#C49A4A] focus:bg-white"
          />
          <div className="flex flex-wrap items-center gap-1.5 mt-2">
            <span className="text-[11px] text-[#77716A] mr-1">Insert tag:</span>
            {WA_TEMPLATE_VARS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => insertPlaceholder(tag)}
                className="px-2 py-1 text-[11px] font-mono bg-[#FAF5EB] border border-[#E8DDC8] text-[#6B5120] rounded-lg hover:border-[#C49A4A] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {tag}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-[#77716A] mt-1.5">
          </p>
        </div>
      </div>
      </fieldset>
    </div>
  )
}

const WEEKLY_HOLIDAY_OPTIONS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'None',
]

export function LocationHoursTab({ form, onChange, isEditing = false, headerAction = null }) {
  const [lookingUpPostal, setLookingUpPostal] = useState(false)
  const [postalHint, setPostalHint] = useState('')
  const activeLookupSeq = useRef(0)

  useEffect(() => {
    if (!isEditing) {
      setLookingUpPostal(false)
      setPostalHint('')
    }
  }, [isEditing])

  const handlePostalCodeChange = async (rawValue) => {
    const digitsOnly = rawValue.replace(/\D/g, '').slice(0, 6)
    onChange('pin_code', digitsOnly)
    setPostalHint('')

    if (!isEditing || digitsOnly.length !== 6) {
      activeLookupSeq.current += 1
      setLookingUpPostal(false)
      return
    }

    const seq = ++activeLookupSeq.current
    setLookingUpPostal(true)
    try {
      const result = await adminApi.lookupPostalCode(digitsOnly)
      if (seq !== activeLookupSeq.current) return
      if (result?.found) {
        if (result.city) onChange('city', result.city)
        if (result.state) onChange('state', result.state)
      } else {
        setPostalHint('Postal code not found — please enter City and State manually.')
      }
    } catch {
      if (seq === activeLookupSeq.current) {
        setPostalHint('Unable to look up postal code right now.')
      }
    } finally {
      if (seq === activeLookupSeq.current) {
        setLookingUpPostal(false)
      }
    }
  }

  const computedSummary = composeBusinessHoursString({
    working_days: form.working_days,
    opening_time: form.opening_time,
    closing_time: form.closing_time,
    weekly_holiday: form.weekly_holiday,
  })

  return (
    <div>
      <TabSectionHeader
        icon={MapPin}
        title="Business Location & Hours"
        subtitle="Manage your showroom address and operating schedule"
        action={headerAction}
      />

      <fieldset disabled={!isEditing} className="min-w-0 border-0 p-0 m-0">
      <div className="space-y-5">
        <div>
          <FieldLabel label="Shop Address" />
          <textarea
            rows={2}
            value={form.address}
            onChange={(e) => onChange('address', e.target.value)}
            placeholder="Showroom street address, landmark..."
            className="w-full px-3.5 py-2.5 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] placeholder:text-[#9D9386] focus:outline-none focus:border-[#C49A4A] focus:bg-white"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <FieldInput
              icon={MapPin}
              label="Postal Code"
              value={form.pin_code}
              onChange={(e) => handlePostalCodeChange(e.target.value)}
              placeholder="e.g. 522503"
              maxLength={6}
              inputMode="numeric"
            />
            {(lookingUpPostal || postalHint) && (
              <p className="text-[11px] text-[#77716A] mt-1">
                {lookingUpPostal ? 'Looking up City & State...' : postalHint}
              </p>
            )}
          </div>
          <FieldInput
            icon={Building2}
            label="City"
            value={form.city}
            onChange={(e) => onChange('city', e.target.value)}
            placeholder="e.g. Guntur"
          />
          <FieldInput
            icon={MapPin}
            label="State"
            value={form.state}
            onChange={(e) => onChange('state', e.target.value)}
            placeholder="e.g. Andhra Pradesh"
          />
        </div>

        <div className="pt-4 border-t border-[#E8DDC8]/70 space-y-4">
          <h3 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9A742E]">
            Showroom Operating Hours
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <FieldInput
              icon={Clock}
              type="time"
              label="Opening Time"
              value={form.opening_time}
              onChange={(e) => onChange('opening_time', e.target.value)}
            />
            <FieldInput
              icon={Clock}
              type="time"
              label="Closing Time"
              value={form.closing_time}
              onChange={(e) => onChange('closing_time', e.target.value)}
            />
            <FieldInput
              icon={Calendar}
              label="Working Days"
              value={form.working_days}
              onChange={(e) => onChange('working_days', e.target.value)}
              placeholder="Mon – Sat"
            />
            <div>
              <FieldLabel label="Weekly Holiday" />
              <select
                value={form.weekly_holiday}
                onChange={(e) => onChange('weekly_holiday', e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl text-base sm:text-sm text-[#252525] focus:outline-none focus:border-[#C49A4A] focus:bg-white"
              >
                <option value="">Select day</option>
                {WEEKLY_HOLIDAY_OPTIONS.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF5EB] border border-[#E8DDC8] px-4 py-3 text-xs text-[#554B3E] flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong>Storefront Hours Preview:</strong>{' '}
              {computedSummary || form.business_hours || 'Configure working days & times above'}
            </span>
          </div>
        </div>
      </div>
      </fieldset>
    </div>
  )
}
