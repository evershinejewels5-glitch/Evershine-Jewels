import { AlertCircle, Sparkles } from 'lucide-react'

export function ProductGridSkeleton({ count = 4 }) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="bg-white border border-[#E5D2A5]/40 rounded-lg overflow-hidden animate-pulse"
        >
          <div className="aspect-[4/5] bg-[#EFE9DC]" />
          <div className="p-3 sm:p-4 space-y-2.5">
            <div className="h-3 w-16 bg-[#EFE9DC] rounded" />
            <div className="h-4 w-3/4 bg-[#EFE9DC] rounded" />
            <div className="h-3 w-1/2 bg-[#EFE9DC] rounded" />
            <div className="h-9 w-full bg-[#EFE9DC] rounded mt-2" />
          </div>
        </div>
      ))}
    </div>
  )
}

export function ErrorBanner({ message, onRetry }) {
  return (
    <div className="bg-white border border-red-200 rounded-lg p-5 sm:p-6 text-center max-w-lg mx-auto my-8">
      <AlertCircle className="w-8 h-8 text-red-600 mx-auto mb-2.5" strokeWidth={1.6} />
      <p className="text-sm sm:text-base text-[#252525] font-medium mb-1">
        Unable to load content
      </p>
      <p className="text-xs sm:text-sm text-[#777777] mb-4">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center min-h-[40px] px-5 py-2 text-xs sm:text-sm font-medium bg-[#252525] text-white rounded hover:bg-[#3a3a3a] transition-colors cursor-pointer"
        >
          Try Again
        </button>
      )}
    </div>
  )
}

export function EmptyState({ title, description, action }) {
  return (
    <div className="bg-white border border-[#E5D2A5]/50 rounded-lg p-8 sm:p-12 text-center max-w-lg mx-auto my-6">
      <div className="w-12 h-12 rounded-full bg-[#F8F5EF] border border-[#E5D2A5] flex items-center justify-center mx-auto mb-4">
        <Sparkles className="w-5 h-5 text-[#C6A15B]" strokeWidth={1.6} />
      </div>
      <h3 className="font-serif text-2xl font-medium text-[#252525] mb-2">{title}</h3>
      <p className="text-sm text-[#777777] mb-5 leading-relaxed">{description}</p>
      {action}
    </div>
  )
}
