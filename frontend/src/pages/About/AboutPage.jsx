import { Link } from 'react-router-dom'
import { ArrowRight, Award, HeartHandshake, MessageCircle, Sparkles } from 'lucide-react'
import { useSettings } from '../../contexts/SettingsContext'
import { openGeneralWhatsApp, sanitizeWhatsAppNumber } from '../../services/whatsappService'
import RichStoryText from '../../components/common/RichStoryText'

export default function AboutPage() {
  const { settings } = useSettings()
  const businessName = settings?.business_name || 'EVERSHINE JEWELS'
  const hasWhatsApp = Boolean(sanitizeWhatsAppNumber(settings?.whatsapp_number))
  const storyText =
    settings?.about_story ||
    `${businessName} is dedicated to creating fine gold jewellery that honours Indian craftsmanship while embracing quiet modern elegance. From heirloom bridal necklaces to refined everyday bands, each design is chosen for enduring beauty and honest quality.`

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16 space-y-14 sm:space-y-20">
      {/* Editorial Intro */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 space-y-5">
          <div className="flex flex-wrap items-center gap-2 text-xs tracking-[0.24em] uppercase text-[#9A742E]">
            <span>{settings?.tagline || 'Our Heritage & Story'}</span>
            {settings?.established_year && (
              <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5D2A5] text-[10px] tracking-[0.18em]">
                Est. {settings.established_year}
              </span>
            )}
          </div>
          <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[#252525] leading-tight">
            {settings?.about_title || `Crafted in Pure Gold at ${businessName}`}
          </h1>
          <RichStoryText
            text={storyText}
            className="text-sm sm:text-base text-[#555555] leading-relaxed space-y-2"
          />
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/collections"
              className="min-h-[46px] inline-flex items-center gap-2 px-6 py-2.5 bg-[#252525] text-white text-sm font-medium rounded-lg hover:bg-[#3a3a3a] transition-colors"
            >
              Explore Collections
              <ArrowRight className="w-4 h-4 text-[#E5D2A5]" />
            </Link>
            {hasWhatsApp && (
              <button
                type="button"
                onClick={() => openGeneralWhatsApp(settings)}
                className="min-h-[46px] inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-[#C6A15B] text-[#252525] text-sm font-medium rounded-lg hover:bg-[#F8F5EF] transition-colors cursor-pointer"
              >
                <MessageCircle className="w-4 h-4 text-[#C6A15B]" />
                Speak With Us
              </button>
            )}
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="aspect-[4/3] rounded-2xl overflow-hidden border border-[#E5D2A5]/70 bg-white">
            <img
              src="/images/samples/atelier-story.svg"
              alt={`${businessName} Gold Atelier`}
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* Quality & Service Pillars */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E5D2A5]/60 rounded-xl p-7 space-y-3">
          <div className="w-11 h-11 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center">
            <Award className="w-5 h-5 text-[#C6A15B]" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#252525]">
            Quality Commitment
          </h2>
          <p className="text-sm text-[#777777] leading-relaxed">
            Every ornament across our 18K, 22K, and 24K ranges undergoes careful finishing checks,
            accurate weight verification, and clear specification sharing before purchase.
          </p>
        </div>

        <div className="bg-white border border-[#E5D2A5]/60 rounded-xl p-7 space-y-3">
          <div className="w-11 h-11 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-[#C6A15B]" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#252525]">
            Modern Indian Aesthetic
          </h2>
          <p className="text-sm text-[#777777] leading-relaxed">
            We balance rich traditional Indian motifs—jhumkas, kadas, and bridal necklaces—with
            clean proportions suited for both milestone celebrations and daily elegance.
          </p>
        </div>

        <div className="bg-white border border-[#E5D2A5]/60 rounded-xl p-7 space-y-3">
          <div className="w-11 h-11 rounded-lg bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center">
            <HeartHandshake className="w-5 h-5 text-[#C6A15B]" />
          </div>
          <h2 className="font-serif text-2xl font-semibold text-[#252525]">
            Personal Showroom Service
          </h2>
          <p className="text-sm text-[#777777] leading-relaxed">
            Jewellery is deeply personal. Instead of automated checkouts, we guide every enquiry
            personally on WhatsApp and in our showroom so every choice feels effortless.
          </p>
        </div>
      </section>
    </div>
  )
}
