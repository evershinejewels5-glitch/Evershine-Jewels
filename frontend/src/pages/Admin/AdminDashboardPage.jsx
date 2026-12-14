import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Box,
  CheckCircle2,
  Clock,
  Settings,
  Tag,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { adminApi } from '../../services/jewelleryService'
import { getApiErrorMessage } from '../../services/api'
import {
  isVideoMedia,
  optimizeImageUrl,
} from '../../utils/formatters'
import { ErrorBanner } from '../../components/common/LoadingState'

function DiamondWatermark() {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className="w-14 h-14 text-[#C49A4A]/15 pointer-events-none select-none"
      aria-hidden="true"
    >
      <path
        d="M16 12h32l12 16-28 28L4 28 16 12Z"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M4 28h56M16 12l8 16 8 28 8-28 8-16"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function formatRelativeTime(isoString) {
  if (!isoString) return ''
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return ''
  const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000))
  if (diffSec < 60) return 'Just now'
  const diffMin = Math.floor(diffSec / 60)
  if (diffMin < 60) return `${diffMin} min${diffMin === 1 ? '' : 's'} ago`
  const diffHr = Math.floor(diffMin / 60)
  if (diffHr < 24) return `${diffHr} hour${diffHr === 1 ? '' : 's'} ago`
  const diffDay = Math.floor(diffHr / 24)
  if (diffDay < 30) return `${diffDay} day${diffDay === 1 ? '' : 's'} ago`
  return date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export default function AdminDashboardPage() {
  const { admin } = useAuth()

  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const loadDashboard = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const dashData = await adminApi.getDashboard()
      setStats(dashData)
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard overview.'))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDashboard()
  }, [loadDashboard])

  if (loading) {
    return (
      <div className="space-y-5 animate-pulse">
        <div className="h-10 w-64 bg-[#EFE9DC] rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="h-24 bg-white border border-[#E8DDC8] rounded-2xl" />
          ))}
        </div>
        <div className="h-64 bg-white border border-[#E8DDC8] rounded-2xl" />
      </div>
    )
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={loadDashboard} />
  }

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Dashboard Header */}
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[#252525] leading-tight">
              Dashboard
            </h1>
            <p className="text-xs sm:text-sm text-[#77716A] mt-0.5">
              Welcome back{admin?.name ? `, ${admin.name}` : ''}! Here&apos;s what&apos;s happening with your jewellery store.
            </p>
          </div>
        </div>
      </div>

      {/* Four Dashboard Statistics Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="relative overflow-hidden bg-white border border-[#E8DDC8] rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FAF5EB] border border-[#E8DDC8] flex items-center justify-center shrink-0">
            <Box className="w-5 h-5 text-[#B78B36]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#77716A]">Total Products</p>
            <p className="text-2xl sm:text-3xl font-semibold text-[#252525] leading-tight mt-0.5">
              {stats.total_products}
            </p>
            <p className="text-[11px] text-[#9A742E] mt-0.5">
              {stats.published_products} published
            </p>
          </div>
          <div className="ml-auto -mr-2 -mb-3">
            <DiamondWatermark />
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-[#E8DDC8] rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-[#FAF5EB] border border-[#E8DDC8] flex items-center justify-center shrink-0">
            <Tag className="w-5 h-5 text-[#B78B36]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#77716A]">Categories</p>
            <p className="text-2xl sm:text-3xl font-semibold text-[#252525] leading-tight mt-0.5">
              {stats.total_categories}
            </p>
            <p className="text-[11px] text-emerald-700 mt-0.5">
              {stats.active_categories} active
            </p>
          </div>
          <div className="ml-auto -mr-2 -mb-3">
            <DiamondWatermark />
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-[#E8DDC8] rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5 text-emerald-600" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#77716A]">Available Products</p>
            <p className="text-2xl sm:text-3xl font-semibold text-emerald-700 leading-tight mt-0.5">
              {stats.available_products}
            </p>
            <p className="text-[11px] text-[#77716A] mt-0.5">Ready for enquiry</p>
          </div>
          <div className="ml-auto -mr-2 -mb-3">
            <DiamondWatermark />
          </div>
        </div>

        <div className="relative overflow-hidden bg-white border border-[#E8DDC8] rounded-2xl p-4 sm:p-5 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-full bg-red-50 border border-red-200 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5 text-red-600" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#77716A]">Unavailable Products</p>
            <p className="text-2xl sm:text-3xl font-semibold text-red-600 leading-tight mt-0.5">
              {stats.unavailable_products}
            </p>
            <p className="text-[11px] text-[#77716A] mt-0.5">
              {stats.unpublished_products} draft
            </p>
          </div>
          <div className="ml-auto -mr-2 -mb-3">
            <DiamondWatermark />
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="bg-white border border-[#E8DDC8] rounded-2xl p-5 sm:p-6 shadow-2xs flex flex-col">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E8DDC8]/60">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#FAF5EB] border border-[#E8DDC8] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4 text-[#B78B36]" />
              </div>
              <h2 className="font-serif text-xl font-semibold text-[#252525]">
                Recent Activity
              </h2>
            </div>

            <Link
              to="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#9A742E] hover:underline"
            >
              View All <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!stats.recent_activity || stats.recent_activity.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-10 text-xs text-[#77716A]">
              No recent database activity recorded yet.
            </div>
          ) : (
            <div className="mt-3 rounded-xl border border-[#E8DDC8]/70 overflow-hidden">
              <div className="hidden sm:grid sm:grid-cols-12 sm:gap-4 px-4 py-2.5 bg-[#FAF5EB] border-b border-[#E8DDC8]/70 text-[11px] font-semibold uppercase tracking-wider text-[#77716A]">
                <span className="col-span-5">Activity</span>
                <span className="col-span-5">Item</span>
                <span className="col-span-2 text-right">Time</span>
              </div>
              <ul className="divide-y divide-[#E8DDC8]/50">
                {stats.recent_activity.map((item, idx) => {
                  const cleanSubtitle =
                    item.kind === 'product' && typeof item.subtitle === 'string'
                      ? item.subtitle.replace(/\s*\([A-Z0-9-]+\)\s*$/, '')
                      : item.subtitle
                  return (
                    <li key={`${item.kind}-${item.subtitle}-${idx}`}>
                      <Link
                        to={item.link}
                        className="grid grid-cols-1 sm:grid-cols-12 sm:items-center gap-1.5 sm:gap-4 px-3 sm:px-4 py-3 hover:bg-[#FCF9F3] transition-colors group"
                      >
                        <div className="sm:col-span-5 flex items-center gap-3 min-w-0">
                          <span className="w-2 h-2 rounded-full bg-[#C49A4A] shrink-0" />
                          {item.image_url ? (
                            isVideoMedia(item.image_url) ? (
                              <video
                                src={optimizeImageUrl(item.image_url)}
                                muted
                                playsInline
                                preload="metadata"
                                className="w-9 h-9 rounded-lg object-cover bg-black shrink-0"
                              />
                            ) : (
                              <img
                                src={optimizeImageUrl(item.image_url, 120)}
                                alt={cleanSubtitle}
                                className="w-9 h-9 rounded-lg object-cover bg-[#FAF5EB] border border-[#E8DDC8] shrink-0"
                              />
                            )
                          ) : (
                            <div className="w-9 h-9 rounded-lg bg-[#FAF5EB] border border-[#E8DDC8] flex items-center justify-center shrink-0">
                              {item.kind === 'settings' ? (
                                <Settings className="w-4 h-4 text-[#9A742E]" />
                              ) : (
                                <Tag className="w-4 h-4 text-[#9A742E]" />
                              )}
                            </div>
                          )}
                          <span className="text-xs font-semibold text-[#252525] group-hover:text-[#9A742E] transition-colors truncate">
                            {item.title}
                          </span>
                        </div>

                        <p className="sm:col-span-5 text-xs text-[#4A433B] truncate pl-5 sm:pl-0">
                          {cleanSubtitle}
                        </p>

                        <span className="sm:col-span-2 text-[11px] text-[#8A8075] sm:text-right pl-5 sm:pl-0 shrink-0">
                          {formatRelativeTime(item.timestamp)}
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          )}
      </div>
    </div>
  )
}
