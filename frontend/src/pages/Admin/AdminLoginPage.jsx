import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  Eye,
  EyeOff,
  Gem,
  Home,
  Lock,
  LogIn,
  Mail,
  Settings,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useSettings } from '../../contexts/SettingsContext'
import { getApiErrorMessage } from '../../services/api'

const FEATURE_HIGHLIGHTS = [
  {
    icon: Gem,
    label: 'Manage Products and Collections',
  },
  {
    icon: Settings,
    label: 'Update Website Settings',
  },
  {
    icon: BarChart3,
    label: 'View Dashboard Analytics',
  },
]

function DiamondCrest({ className = 'w-6 h-6 text-white' }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M6 4h12l4 5.5L12 20 2 9.5 6 4z" />
      <path d="M2 9.5h20" />
      <path d="M12 20L8.5 9.5 10.5 4" />
      <path d="M12 20l3.5-10.5L13.5 4" />
    </svg>
  )
}

export default function AdminLoginPage() {
  const { login, isAuthenticated, loading } = useAuth()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  if (!loading && isAuthenticated) {
    return <Navigate to="/admin" replace />
  }

  const businessName = settings?.business_name || 'EVERSHINE JEWELS'
  const logoSrc = settings?.logo_url || '/images/evershine-logo.png'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (!email.trim() || !password) {
      setError('Please enter both your admin email and password.')
      return
    }

    setSubmitting(true)
    try {
      await login(email.trim(), password)
      navigate('/admin', { replace: true })
    } catch (err) {
      setError(getApiErrorMessage(err, 'Unable to sign in. Check your credentials.'))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="min-h-screen flex flex-col justify-between bg-[#F8F3EA] text-[#252525] relative overflow-x-hidden"
      style={{
        backgroundImage:
          'radial-gradient(circle at 18% 22%, #FFFDF9 0%, #F8F3EA 58%, #F2E9DA 100%)',
      }}
    >
      {/* Desktop right-side ambient jewellery showcase backdrop */}
      <div
        className="hidden lg:block pointer-events-none select-none absolute inset-y-0 right-0 w-[38%] xl:w-[40%] overflow-hidden"
        aria-hidden="true"
      >
        <img
          src="/images/login-showcase.jpg"
          alt=""
          className="w-full h-full object-cover object-left"
        />
        <div
          className="absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-[#F8F3EA] via-[#F8F3EA]/70 to-transparent"
        />
        <div
          className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#F8F3EA] to-transparent"
        />
      </div>

      {/* Main Responsive Split Layout */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-10 py-8 sm:py-12">
        <div className="w-full max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-12 items-center gap-8 md:gap-6 lg:gap-10">
          {/* Mobile-only compact brand header */}
          <div className="md:hidden flex flex-col items-center text-center pt-1 pb-2">
            <img
              src={logoSrc}
              alt={businessName}
              className="w-16 h-16 rounded-2xl object-cover border border-[#E8DDC8] shadow-sm mb-3"
            />
            <span className="font-serif text-2xl font-semibold tracking-[0.14em] text-[#A8792E] uppercase">
              {businessName}
            </span>
            <div className="flex items-center gap-2.5 mt-1.5 w-full max-w-[260px] justify-center">
              <span className="h-px flex-1 bg-[#C49A4A]/50" />
              <span className="text-[10px] tracking-[0.22em] text-[#77716A] uppercase font-medium whitespace-nowrap">
              </span>
              <span className="h-px flex-1 bg-[#C49A4A]/50" />
            </div>
          </div>

          {/* Left Section – Brand Introduction (Tablet & Desktop) */}
          <section className="hidden md:flex md:col-span-5 lg:col-span-4 flex-col items-start">
            {/* Brand Logo + Wordmark */}
            <div className="flex flex-col items-center text-center mb-7 lg:mb-8">
              <img
                src={logoSrc}
                alt={businessName}
                className="w-14 h-14 rounded-2xl object-cover border border-[#E8DDC8] shadow-sm mb-3"
              />
              <p className="font-serif text-[22px] lg:text-[26px] font-semibold tracking-[0.12em] text-[#A8792E] uppercase whitespace-nowrap leading-tight">
                {businessName}
              </p>
              <div className="flex items-center gap-2.5 mt-1.5 w-full justify-center">
                <span className="h-px flex-1 bg-[#C49A4A]/55" />
                <span className="text-[10px] tracking-[0.22em] text-[#77716A] uppercase font-medium whitespace-nowrap">
                </span>
                <span className="h-px flex-1 bg-[#C49A4A]/55" />
              </div>
            </div>

            <h1 className="font-serif text-4xl lg:text-[44px] font-semibold text-[#252525] leading-[1.1] tracking-tight mb-3">
              Welcome Back
            </h1>
            <p className="text-sm lg:text-[15px] text-[#77716A] leading-relaxed max-w-xs mb-7">
              Sign in to manage your jewellery collection and business settings.
            </p>

            <ul className="space-y-3.5 w-full max-w-xs">
              {FEATURE_HIGHLIGHTS.map((item) => {
                const Icon = item.icon
                return (
                  <li key={item.label} className="flex items-center gap-3.5">
                    <span className="w-9 h-9 rounded-full bg-[#E8C77E]/25 border border-[#E8DDC8] flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#A8792E]" strokeWidth={1.7} />
                    </span>
                    <span className="text-sm text-[#252525]/90 font-medium leading-snug">
                      {item.label}
                    </span>
                  </li>
                )
              })}
            </ul>

            {/* Decorative gold divider with diamond */}
            <div className="flex items-center gap-3 w-full max-w-[260px] mt-8">
              <span className="h-px flex-1 bg-[#C49A4A]/45" />
              <DiamondCrest className="w-4 h-4 text-[#A8792E]" />
              <span className="h-px flex-1 bg-[#C49A4A]/45" />
            </div>
          </section>

          {/* Center Section – Premium White Login Card */}
          <section className="md:col-span-7 lg:col-span-4 flex justify-center w-full">
            <div className="relative w-full max-w-[390px] mt-6 md:mt-4 bg-white rounded-[22px] border border-[#E8DDC8]/80 shadow-[0_22px_50px_-15px_rgba(125,92,38,0.16)] px-5 sm:px-8 pt-12 pb-7">
              {/* Overlapping Circular Gold Diamond Emblem */}
              <div className="absolute -top-9 left-1/2 -translate-x-1/2 w-[74px] h-[74px] rounded-full bg-white flex items-center justify-center shadow-[0_-4px_16px_rgba(125,92,38,0.08)]">
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center shadow-sm"
                  style={{
                    background:
                      'linear-gradient(135deg, #E8C77E 0%, #C49A4A 55%, #A8792E 100%)',
                  }}
                >
                  <DiamondCrest className="w-7 h-7 text-white" />
                </div>
              </div>

              <div className="text-center mb-6">
                <h2 className="font-serif text-3xl sm:text-[34px] font-semibold text-[#252525] leading-tight">
                  Sign In
                </h2>
                <p className="text-xs sm:text-sm text-[#77716A] mt-1">
                  Access your admin dashboard
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                <div>
                  <label htmlFor="admin-email" className="sr-only">
                    Admin Email
                  </label>
                  <div className="relative">
                    <Mail
                      className="w-4 h-4 text-[#77716A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.7}
                    />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter admin email"
                      className="w-full min-h-[48px] pl-10 pr-4 py-2.5 bg-white border border-[#E8DDC8] rounded-xl text-sm text-[#252525] placeholder:text-[#77716A]/80 focus:outline-none focus:border-[#C49A4A] focus:ring-2 focus:ring-[#E8C77E]/30 transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="admin-password" className="sr-only">
                    Password
                  </label>
                  <div className="relative">
                    <Lock
                      className="w-4 h-4 text-[#77716A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                      strokeWidth={1.7}
                    />
                    <input
                      id="admin-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter password"
                      className="w-full min-h-[48px] pl-10 pr-11 py-2.5 bg-white border border-[#E8DDC8] rounded-xl text-sm text-[#252525] placeholder:text-[#77716A]/80 focus:outline-none focus:border-[#C49A4A] focus:ring-2 focus:ring-[#E8C77E]/30 transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-[#77716A] hover:text-[#252525] cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-700"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 text-white text-sm font-medium rounded-xl shadow-[0_10px_22px_-8px_rgba(168,121,46,0.65)] hover:brightness-105 active:brightness-95 disabled:opacity-60 transition-all cursor-pointer disabled:cursor-not-allowed"
                  style={{
                    background:
                      'linear-gradient(90deg, #E8C77E 0%, #C49A4A 50%, #A8792E 100%)',
                  }}
                >
                  <LogIn className="w-4 h-4" />
                  <span>{submitting ? 'Signing in...' : 'Sign In to Dashboard'}</span>
                </button>
              </form>

              {/* Divider with "or" */}
              <div className="flex items-center gap-3 my-4">
                <span className="h-px flex-1 bg-[#E8DDC8]" />
                <span className="text-xs text-[#77716A]">or</span>
                <span className="h-px flex-1 bg-[#E8DDC8]" />
              </div>

              <Link
                to="/"
                className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#F8F3EA]/75 hover:bg-[#F8F3EA] border border-[#E8DDC8] rounded-xl text-sm font-medium text-[#252525] transition-colors"
              >
                <Home className="w-4 h-4 text-[#77716A]" />
                <span>Back to Website</span>
              </Link>
            </div>
          </section>

          {/* Right Spacer on Desktop (keeps card centered next to ambient showcase) */}
          <div className="hidden lg:block lg:col-span-4" aria-hidden="true" />
        </div>
      </main>

      {/* Subtle Footer */}
      <footer className="relative z-10 px-4 sm:px-6 pb-5 pt-2">
        <div className="max-w-4xl mx-auto flex items-center justify-center gap-4">
          <span className="hidden sm:block h-px flex-1 bg-[#C49A4A]/35" />
          <p className="text-[11px] sm:text-xs text-[#77716A] text-center tracking-wide">
            © 2026 EVERSHINE JEWELS. All rights reserved.
          </p>
          <span className="hidden sm:block h-px flex-1 bg-[#C49A4A]/35" />
        </div>
      </footer>
    </div>
  )
}
