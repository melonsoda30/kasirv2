import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { cn } from 'cn'
import { BottomNav } from './bottom-nav'

export function MobileLayout({ children, showBottomNav = true, banner }: {
  children: ReactNode
  showBottomNav?: boolean
  banner?: ReactNode
}) {
  const layoutRef = useRef<HTMLDivElement>(null)
  const bannerRef = useRef<HTMLDivElement>(null)
  const hasBanner = !!banner

  useLayoutEffect(() => {
    const layout = layoutRef.current
    const notice = bannerRef.current
    if (!hasBanner || !layout || !notice) return
    const updateOffset = () => layout.style.setProperty('--layout-banner-height', notice.offsetHeight + 'px')
    updateOffset()
    const observer = new ResizeObserver(updateOffset)
    observer.observe(notice)
    return () => {
      observer.disconnect()
      layout.style.removeProperty('--layout-banner-height')
    }
  }, [hasBanner])

  return (
    <div ref={layoutRef} className={cn(
      'mobile-layout flex min-h-dvh w-full min-w-0 flex-col bg-background pl-[env(safe-area-inset-left)] pr-[env(safe-area-inset-right)] [overflow-wrap:anywhere]',
      showBottomNav ? 'pb-[calc(4.5rem+env(safe-area-inset-bottom))]' : 'pb-[env(safe-area-inset-bottom)]',
    )}>
      {banner && <div ref={bannerRef} className="sticky top-0 z-30 shrink-0">{banner}</div>}
      {children}
      {showBottomNav && <BottomNav />}
    </div>
  )
}
