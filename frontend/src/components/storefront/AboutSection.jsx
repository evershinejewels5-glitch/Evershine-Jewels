import { ArrowRight, Compass, MessageCircle, Sparkles } from 'lucide-react'
import { useSettings } from '../../contexts/SettingsContext'
import { openGeneralWhatsApp, sanitizeWhatsAppNumber } from '../../services/whatsappService'
import { scrollToSectionId } from '../../utils/sectionNavigation'

const COLLECTION_HIGHLIGHTS = [
  {
    name: 'Necklaces',
    description: 'Elegant designs for everyday wear and special occasions.',
  },
  {
    name: 'Bangles',
    description: 'Traditional and contemporary styles that add charm to every look.',
  },
  {
    name: 'Earrings',
    description: 'Beautiful designs for every occasion.',
  },
  {
    name: 'Rings',
    description: 'Elegant pieces that celebrate meaningful moments.',
  },
  {
    name: 'Chains & Pendants',
    description: 'Versatile designs that bring simplicity and sophistication together.',
  },
]

export default function AboutSection() {
  const { settings } = useSettings()
  const businessName = settings?.business_name || 'EVERSHINE JEWELS'
  const hasWhatsApp = Boolean(sanitizeWhatsAppNumber(settings?.whatsapp_number))

  return (
    <section
      id="about"
      className="scroll-mt-16 bg-white border-y border-[#E5D2A5]/60 py-8 sm:py-14"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 sm:space-y-8">
        {/* Row 1: Intro + Our Collection */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-center">
          <div className="lg:col-span-6 space-y-4">
            <p className="text-xs tracking-[0.26em] uppercase text-[#9A742E]">
              About Us
            </p>
            <div className="space-y-1">
              <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-[#252525] tracking-tight">
                {businessName}
              </h2>
              <p className="font-serif italic text-lg sm:text-xl text-[#9A742E]">
                Timeless Elegance. Forever Yours.
              </p>
            </div>
            <p className="text-sm sm:text-base text-[#555555] leading-relaxed">
              Welcome to <strong className="font-semibold text-[#252525]">{businessName}</strong>, where
              elegance meets timeless beauty. We believe jewellery is more than just an ornament – it is
              a reflection of personality, a symbol of love, and a part of life&apos;s most precious
              moments.
            </p>
            <p className="text-sm sm:text-base text-[#555555] leading-relaxed">
              Our collection is thoughtfully presented to help you discover jewellery that complements
              every occasion, from everyday elegance to grand celebrations.
            </p>
          </div>

          <div className="lg:col-span-6 bg-[#F8F5EF]/70 border border-[#E5D2A5]/70 rounded-2xl p-6 sm:p-7 space-y-3.5">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white border border-[#E5D2A5] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4 text-[#C6A15B]" />
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#252525]">
                Our Collection
              </h3>
            </div>
            <p className="text-sm text-[#555555] leading-relaxed">
              At {businessName}, explore a beautiful range of jewellery styles, including:
            </p>
            <ul className="space-y-2.5 pt-0.5">
              {COLLECTION_HIGHLIGHTS.map((item) => (
                <li key={item.name} className="flex items-start gap-2.5 text-sm leading-relaxed">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#C6A15B] mt-2 shrink-0" />
                  <span className="text-[#555555]">
                    <strong className="font-semibold text-[#252525]">{item.name}:</strong>{' '}
                    {item.description}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Row 2: Our Philosophy + Discover Your Perfect Jewellery */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-stretch">
          <div className="lg:col-span-5 bg-[#F8F5EF]/70 border border-[#E5D2A5]/70 rounded-2xl p-6 sm:p-7 flex flex-col justify-center space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-white border border-[#E5D2A5] flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4 text-[#C6A15B]" />
              </div>
              <h3 className="font-serif text-2xl font-semibold text-[#252525]">
                Our Philosophy
              </h3>
            </div>
            <p className="text-sm text-[#555555] leading-relaxed">
              We believe every piece of jewellery tells a story. Our aim is to make discovering
              beautiful jewellery simple, enjoyable, and memorable.
            </p>
            <p className="text-sm text-[#555555] leading-relaxed">
              We focus on presenting designs that celebrate tradition, embrace modern style, and
              suit different tastes and occasions.
            </p>
          </div>

          <div className="lg:col-span-7 bg-white border border-[#E5D2A5] rounded-2xl p-6 sm:p-7 flex flex-col justify-between space-y-4 shadow-2xs">
            <div className="space-y-2.5">
              <h3 className="font-serif text-2xl font-semibold text-[#252525]">
                Discover Your Perfect Jewellery
              </h3>
              <p className="text-sm text-[#555555] leading-relaxed">
                Whether you are celebrating a special occasion, choosing a thoughtful gift, or
                looking for something beautiful for yourself, {businessName} invites you to explore
                our collection.
              </p>
              <p className="text-sm text-[#555555] leading-relaxed">
                Browse our jewellery collection, discover your favourite designs, and connect with us
                through WhatsApp for product enquiries.
              </p>
            </div>

            <div className="pt-4 border-t border-[#E5D2A5]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-serif text-base font-semibold tracking-[0.08em] text-[#252525] uppercase">
                  {businessName}
                </p>
                <p className="text-xs sm:text-sm font-semibold text-[#9A742E]">
                  Elegance That Lasts. Beauty That Shines.
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() => scrollToSectionId('collections', { smooth: true })}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-[#252525] text-white text-xs sm:text-sm font-medium rounded-lg hover:bg-[#3a3a3a] transition-colors cursor-pointer"
                >
                  <span>Explore Collection</span>
                  <ArrowRight className="w-4 h-4 text-[#E5D2A5]" />
                </button>
                {hasWhatsApp && (
                  <button
                    type="button"
                    onClick={() => openGeneralWhatsApp(settings)}
                    className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 bg-[#F8F5EF] border border-[#C6A15B] text-[#252525] text-xs sm:text-sm font-medium rounded-lg hover:bg-[#EFE7D6] transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-4 h-4 text-[#C6A15B]" />
                    <span>WhatsApp Enquiry</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
