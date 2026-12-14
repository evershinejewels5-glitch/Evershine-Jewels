function renderFormattedInline(text) {
  const parts = String(text || '').split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g)
  return parts.map((part, idx) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-[#252525]">
          {part.slice(2, -2)}
        </strong>
      )
    }
    if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
      return (
        <em key={idx} className="italic">
          {part.slice(1, -1)}
        </em>
      )
    }
    return part
  })
}

export default function RichStoryText({ text, className = '' }) {
  const lines = String(text || '').split('\n')
  return (
    <div className={className}>
      {lines.map((line, idx) => (
        <p key={idx}>{renderFormattedInline(line)}</p>
      ))}
    </div>
  )
}
