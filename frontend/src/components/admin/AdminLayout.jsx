import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import {
  Camera,
  ChevronDown,
  ExternalLink,
  FolderKanban,
  Gem,
  Images,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  Settings,
  Trash2,
  User,
  X,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useSettings } from '../../contexts/SettingsContext'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import { optimizeImageUrl } from '../../utils/formatters'
import BrandMark from '../common/BrandMark'

const ADMIN_LINKS = [
  { label: 'Dashboard', shortLabel: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', shortLabel: 'Products', to: '/admin/products', icon: Gem },
  { label: 'Categories', shortLabel: 'Categories', to: '/admin/categories', icon: FolderKanban },
  { label: 'Gallery', shortLabel: 'Gallery', to: '/admin/gallery', icon: Images },
  { label: 'Website Settings', shortLabel: 'Settings', to: '/admin/settings', icon: Settings },
  { label: 'My Profile', shortLabel: 'Profile', to: '/admin/profile', icon: User },
]

export function ProtectedAdminRoute({ children }) {
  const { isAuthenticated, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F8F5EF] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-8 h-8 border-2 border-[#C6A15B] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-[#777777]">Verifying admin session...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" replace />
  }

  return children
}

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [profileMenuOpen, setProfileMenuOpen] = useState(false)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState('')
  const profileMenuRef = useRef(null)
  const avatarInputRef = useRef(null)
  const { admin, logout, updateAdmin } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()

  useEffect(() => {
    if (!profileMenuOpen) return undefined
    const handleOutsideClick = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false)
      }
    }
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setProfileMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutsideClick)
    document.addEventListener('keydown', handleEscape)
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      document.removeEventListener('keydown', handleEscape)
    }
  }, [profileMenuOpen])

  const handleLogout = async () => {
    setProfileMenuOpen(false)
    await logout()
    navigate('/admin/login', { replace: true })
  }

  const handleAvatarSelected = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    setAvatarError('')
    setAvatarUploading(true)
    try {
      const updated = await adminApi.uploadProfilePicture(file)
      updateAdmin(updated)
    } catch (err) {
      setAvatarError(getApiErrorMessage(err, 'Failed to upload profile photo.'))
    } finally {
      setAvatarUploading(false)
    }
  }

  const handleRemoveAvatar = async () => {
    setAvatarError('')
    setAvatarUploading(true)
    try {
      const updated = await adminApi.removeProfilePicture()
      updateAdmin(updated)
    } catch (err) {
      setAvatarError(getApiErrorMessage(err, 'Failed to remove profile photo.'))
    } finally {
      setAvatarUploading(false)
    }
  }

  const businessName = settings?.business_name || 'EVERSHINE JEWELS'
  const adminInitial = (admin?.name || 'A').trim().charAt(0).toUpperCase()
  const avatarSrc = admin?.profile_image_url ? optimizeImageUrl(admin.profile_image_url) : ''

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#FAF5EB] border-r border-[#E8DDC8] text-[#252525] p-5">
      <div className="space-y-6">
        {/* Sidebar Brand Header */}
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#E8DDC8]">
          <Link
            to="/admin"
            onClick={() => setSidebarOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <img
              src={settings?.logo_url || '/images/evershine-logo.png'}
              alt={businessName}
              className="h-10 w-10 rounded-xl object-cover border border-[#E5D2A5] shadow-xs shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <span className="block font-serif text-sm font-semibold tracking-[0.07em] text-[#252525] uppercase">
                {businessName}
              </span>
              <span className="block text-[10px] tracking-[0.2em] text-[#9A742E] uppercase mt-0.5">
                Admin Panel
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 text-[#77716A] hover:text-[#252525] rounded-lg cursor-pointer"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1.5" aria-label="Admin navigation">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition-all ${
                    isActive
                      ? 'bg-gradient-to-r from-[#D5AC5C] to-[#B78B36] text-white font-semibold shadow-sm'
                      : 'text-[#4A433B] hover:bg-white hover:text-[#252525] border border-transparent hover:border-[#E8DDC8]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-white' : 'text-[#9A742E]'
                      }`}
                    />
                    <span>{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen bg-[#F8F5EF] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
          <div className="fixed inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl">
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Main Column (Top Bar + Outlet) */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Admin Top Bar with View Customer Site & Sign Out in Top Right */}
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-[#E8DDC8] px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2.5">
          {/* Left: Mobile Drawer Trigger + Brand (Mobile) OR Section Context (Desktop) */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1 text-[#252525] hover:text-[#C6A15B] cursor-pointer shrink-0"
              aria-label="Open admin menu"
            >
              <Menu className="w-6 h-6" />
            </button>

            <div className="lg:hidden min-w-0">
              <BrandMark
                compact
                logoUrl={settings?.logo_url}
                businessName="EVERSHINE"
              />
            </div>
          </div>

          {/* Right: View Customer Site & Admin Profile Menu */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <Link
              to="/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View Customer Site"
              className="min-h-[38px] sm:min-h-[40px] inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-medium text-[#252525] bg-[#FCF9F3] border border-[#E8DDC8] rounded-xl hover:border-[#C49A4A] hover:bg-[#FAF5EB] transition-colors"
            >
              <ExternalLink className="w-4 h-4 text-[#9A742E] shrink-0" />
              <span className="hidden sm:inline whitespace-nowrap">View Customer Site</span>
            </Link>

            {admin && (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  onClick={() => {
                    setAvatarError('')
                    setProfileMenuOpen((prev) => !prev)
                  }}
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                  title={`${admin.name} (${admin.email})`}
                  className="min-h-[38px] sm:min-h-[40px] inline-flex items-center gap-2 px-1.5 sm:px-2.5 py-1 rounded-xl bg-[#FAF5EB] border border-[#E8DDC8] hover:border-[#C49A4A] transition-colors cursor-pointer"
                >
                  {avatarSrc ? (
                    <img
                      src={avatarSrc}
                      alt={admin.name}
                      className="w-7 h-7 rounded-full object-cover border border-[#D5AC5C] shrink-0"
                    />
                  ) : (
                    <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D5AC5C] to-[#A8792E] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                      {adminInitial}
                    </div>
                  )}
                  <div className="hidden lg:block leading-tight text-left max-w-[160px] xl:max-w-[200px]">
                    <p className="text-xs font-semibold text-[#252525] truncate">
                      {admin.name}
                    </p>
                    <p className="text-[10px] text-[#77716A] truncate">
                      {admin.email}
                    </p>
                  </div>
                  <ChevronDown
                    className={`w-3.5 h-3.5 text-[#77716A] shrink-0 transition-transform ${
                      profileMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  onChange={handleAvatarSelected}
                  className="hidden"
                />

                {profileMenuOpen && (
                  <div
                    role="menu"
                    aria-label="Admin profile menu"
                    className="absolute right-0 mt-2 w-68 rounded-2xl bg-white border border-[#E8DDC8] shadow-xl p-2 z-50"
                  >
                    <div className="flex items-center gap-3 px-2.5 py-2.5 border-b border-[#E8DDC8]/70">
                      {avatarSrc ? (
                        <img
                          src={avatarSrc}
                          alt={admin.name}
                          className="w-11 h-11 rounded-full object-cover border border-[#D5AC5C] shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-full bg-gradient-to-br from-[#D5AC5C] to-[#A8792E] text-white text-sm font-semibold flex items-center justify-center shrink-0">
                          {adminInitial}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#252525] truncate">
                          {admin.name}
                        </p>
                        <p className="text-[11px] text-[#77716A] truncate">
                          {admin.email}
                        </p>
                      </div>
                    </div>

                    {avatarError && (
                      <div className="mx-1.5 mt-2 px-2.5 py-2 rounded-lg bg-red-50 border border-red-200 text-[11px] text-red-700">
                        {avatarError}
                      </div>
                    )}

                    <div className="pt-1.5 space-y-1">
                      <button
                        type="button"
                        role="menuitem"
                        disabled={avatarUploading}
                        onClick={() => avatarInputRef.current?.click()}
                        className="w-full min-h-[38px] flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#252525] rounded-xl hover:bg-[#FAF5EB] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        {avatarUploading ? (
                          <Loader2 className="w-4 h-4 text-[#9A742E] animate-spin shrink-0" />
                        ) : (
                          <Camera className="w-4 h-4 text-[#9A742E] shrink-0" />
                        )}
                        <span>
                          {avatarUploading
                            ? 'Uploading photo...'
                            : avatarSrc
                              ? 'Change Profile Photo'
                              : 'Upload Profile Photo'}
                        </span>
                      </button>

                      {avatarSrc && (
                        <button
                          type="button"
                          role="menuitem"
                          disabled={avatarUploading}
                          onClick={handleRemoveAvatar}
                          className="w-full min-h-[38px] flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-[#77716A] rounded-xl hover:bg-[#FAF5EB] hover:text-[#252525] disabled:opacity-60 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4 shrink-0" />
                          <span>Remove Profile Photo</span>
                        </button>
                      )}

                      <div className="my-1 border-t border-[#E8DDC8]/70" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={handleLogout}
                        className="w-full min-h-[38px] flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-red-700 rounded-xl hover:bg-red-50 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-4 h-4 shrink-0" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 min-w-0 p-4 pb-24 sm:p-6 sm:pb-24 lg:p-8 lg:pb-8">
          <div className="max-w-6xl mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile admin navigation"
        className="lg:hidden fixed inset-x-0 bottom-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#E8DDC8] shadow-[0_-4px_20px_rgba(37,37,37,0.06)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-6 h-16">
          {ADMIN_LINKS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 min-h-[44px] text-[11px] font-medium transition-colors ${
                    isActive
                      ? 'text-[#B78B36]'
                      : 'text-[#777777] hover:text-[#252525]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`w-5 h-5 ${isActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
                    <span>{item.shortLabel}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </div>
      </nav>
    </div>
  )
}
