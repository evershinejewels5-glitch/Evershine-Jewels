import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Menu, X } from 'lucide-react'
import { useSettings } from '../../contexts/SettingsContext'
import {
  isSinglePagePath,
  navigateToSection,
  useActiveSection,
} from '../../utils/sectionNavigation'
import BrandMark from '../common/BrandMark'

const SECTION_IDS = ['home', 'collections', 'about', 'contact']

const NAV_ITEMS = [
  { label: 'Home', sectionId: 'home' },
  { label: 'Collections', sectionId: 'collections' },
  { label: 'About Us', sectionId: 'about' },
  { label: 'Contact Us', sectionId: 'contact' },
]

export default function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { settings } = useSettings()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const isSinglePage = isSinglePagePath(pathname)
  const activeSection = useActiveSection(SECTION_IDS, isSinglePage)

  const handleTabClick = (sectionId) => {
    navigateToSection(sectionId, {
      navigate,
      pathname,
      onNavigate: () => setMobileMenuOpen(false),
    })
  }

  useEffect(() => {
    if (!mobileMenuOpen) return undefined
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setMobileMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [mobileMenuOpen])

  return (
    <>
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-[#E5D2A5]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-12 sm:h-14 gap-3">
            {/* Brand Logo (Left on both Mobile & Desktop) */}
            <Link
              to="/"
              onClick={(e) => {
                if (isSinglePage) {
                  e.preventDefault()
                  handleTabClick('home')
                }
              }}
              className="min-w-0"
            >
              <BrandMark
                variant="editorial"
                businessName={settings?.business_name || 'EVERSHINE JEWELS'}
              />
            </Link>

            {/* Mobile Top-Right Menu Toggle */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-full border border-[#E5D2A5] bg-white text-[#113337] hover:border-[#C6A15B] transition-colors cursor-pointer shrink-0"
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4" strokeWidth={1.8} />
              ) : (
                <Menu className="w-4 h-4" strokeWidth={1.8} />
              )}
            </button>

            {/* Desktop Navigation (Right-aligned) */}
            <nav className="hidden md:flex items-center gap-6 lg:gap-7 ml-auto" aria-label="Main navigation">
              {NAV_ITEMS.map((item) => {
                const isActive = isSinglePage && activeSection === item.sectionId
                return (
                  <button
                    key={item.sectionId}
                    type="button"
                    onClick={() => handleTabClick(item.sectionId)}
                    className={`text-xs lg:text-[13px] tracking-[0.06em] uppercase transition-colors py-0.5 border-b-2 cursor-pointer ${isActive
                      ? 'text-[#252525] font-medium border-[var(--color-gold-primary)]'
                      : 'text-[#777777] hover:text-[#252525] border-transparent'
                      }`}
                  >
                    {item.label}
                  </button>
                )
              })}
            </nav>
          </div>
        </div>
      </header>

      {/* Mobile Floating Dropdown Card (Top Right) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-black/20"
            onClick={() => setMobileMenuOpen(false)}
            aria-hidden="true"
          />
          <nav
            aria-label="Mobile navigation"
            className="fixed top-14 right-4 w-64 bg-white rounded-2xl border border-[#E5D2A5]/70 shadow-xl py-2.5 overflow-hidden"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = isSinglePage && activeSection === item.sectionId
              return (
                <button
                  key={item.sectionId}
                  type="button"
                  onClick={() => handleTabClick(item.sectionId)}
                  className={`w-full text-left px-5 py-3 text-[15px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#F8F5EF] text-[#113337] font-semibold'
                      : 'text-[#113337]/90 hover:bg-[#FAF6EE]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>
      )}
    </>
  )
}
