import { useEffect, useRef, useState } from 'react'

export const SINGLE_PAGE_ROUTES = new Set(['/', '/collections', '/about', '/contact'])
const SECTION_SELECT_EVENT = 'evershine:section-select'

export function isSinglePagePath(pathname) {
  return SINGLE_PAGE_ROUTES.has(pathname)
}

export function notifyActiveSection(sectionId) {
  if (!sectionId) return
  window.dispatchEvent(
    new CustomEvent(SECTION_SELECT_EVENT, { detail: { sectionId } })
  )
}

export function scrollToSectionId(sectionId, { smooth = true } = {}) {
  const targetId = sectionId || 'home'
  notifyActiveSection(targetId)

  if (targetId === 'home') {
    window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' })
    return
  }

  const el = document.getElementById(targetId)
  if (el) {
    el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' })
  }
}

export function navigateToSection(sectionId, { navigate, pathname, onNavigate } = {}) {
  if (onNavigate) onNavigate()

  if (isSinglePagePath(pathname)) {
    scrollToSectionId(sectionId, { smooth: true })
    const search = window.location.search || ''
    const nextUrl = sectionId === 'home' ? `/${search}` : `/${search}#${sectionId}`
    window.history.replaceState(null, '', nextUrl)
    return
  }

  if (navigate) {
    navigate(sectionId === 'home' ? '/' : `/#${sectionId}`)
  }
}

export function useActiveSection(sectionIds, enabled = true) {
  const [activeSection, setActiveSection] = useState(sectionIds[0] || 'home')
  const lockUntilRef = useRef(0)

  useEffect(() => {
    if (!enabled) return undefined

    const handleManualSelect = (e) => {
      const nextId = e?.detail?.sectionId
      if (nextId && sectionIds.includes(nextId)) {
        lockUntilRef.current = Date.now() + 800
        setActiveSection(nextId)
      }
    }

    const computeActive = () => {
      if (Date.now() < lockUntilRef.current) return

      const scrollTop = window.scrollY
      if (scrollTop < 80) {
        setActiveSection(sectionIds[0] || 'home')
        return
      }

      const maxScroll = document.documentElement.scrollHeight - window.innerHeight
      if (maxScroll > 0 && scrollTop >= maxScroll - 32) {
        setActiveSection(sectionIds[sectionIds.length - 1])
        return
      }

      const offset = 160
      let current = sectionIds[0] || 'home'
      for (const id of sectionIds) {
        const el = document.getElementById(id)
        if (!el) continue
        const top = el.getBoundingClientRect().top + scrollTop - offset
        if (scrollTop >= top) {
          current = id
        }
      }
      setActiveSection(current)
    }

    const initialHash = window.location.hash ? window.location.hash.replace('#', '') : ''
    if (initialHash && sectionIds.includes(initialHash)) {
      lockUntilRef.current = Date.now() + 800
      setActiveSection(initialHash)
    } else {
      computeActive()
    }

    window.addEventListener(SECTION_SELECT_EVENT, handleManualSelect)
    window.addEventListener('scroll', computeActive, { passive: true })
    window.addEventListener('resize', computeActive, { passive: true })
    return () => {
      window.removeEventListener(SECTION_SELECT_EVENT, handleManualSelect)
      window.removeEventListener('scroll', computeActive)
      window.removeEventListener('resize', computeActive)
    }
  }, [sectionIds, enabled])

  return activeSection
}
