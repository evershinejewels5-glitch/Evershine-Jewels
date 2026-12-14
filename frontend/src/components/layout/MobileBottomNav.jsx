import { useLocation, useNavigate } from 'react-router-dom'
import { Gem, Home, Info, PhoneCall } from 'lucide-react'
import {
  isSinglePagePath,
  navigateToSection,
  useActiveSection,
} from '../../utils/sectionNavigation'

const SECTION_IDS = ['home', 'collections', 'about', 'contact']

const MOBILE_TABS = [
  { label: 'Home', sectionId: 'home', icon: Home },
  { label: 'Collections', sectionId: 'collections', icon: Gem },
  { label: 'About', sectionId: 'about', icon: Info },
  { label: 'Contact', sectionId: 'contact', icon: PhoneCall },
]

export default function MobileBottomNav() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isSinglePage = isSinglePagePath(pathname)
  const activeSection = useActiveSection(SECTION_IDS, isSinglePage)

  // ProductDetailsPage renders its own sticky WhatsApp enquiry bar at the bottom on mobile.
  if (pathname.startsWith('/products/')) {
    return null
  }

  return (
    <nav
      aria-label="Mobile quick navigation"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 bg-white/95 backdrop-blur-md border-t border-[#E5D2A5] shadow-[0_-4px_20px_rgba(37,37,37,0.06)] pb-[env(safe-area-inset-bottom)]"
    >
      <div className="grid grid-cols-4 h-16">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon
          const isActive = isSinglePage && activeSection === tab.sectionId
          return (
            <button
              key={tab.sectionId}
              type="button"
              onClick={() => navigateToSection(tab.sectionId, { navigate, pathname })}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors touch-manipulation cursor-pointer ${
                isActive
                  ? 'text-[#9A742E]'
                  : 'text-[#777777] active:text-[#252525]'
              }`}
            >
              <span
                className={`px-3 py-1 rounded-full transition-colors ${
                  isActive ? 'bg-[#F8F5EF] border border-[#E5D2A5]' : ''
                }`}
              >
                <Icon className="w-4 h-4" strokeWidth={isActive ? 2.1 : 1.7} />
              </span>
              <span className="leading-none">{tab.label}</span>
            </button>
          )
        })}
      </div>
    </nav>
  )
}
