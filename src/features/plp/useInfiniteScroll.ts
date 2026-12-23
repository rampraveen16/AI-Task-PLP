import { useEffect, useRef, useState } from 'react'

// Fires slightly before the sentinel scrolls into view.
const ROOT_MARGIN = '200px'

/**
 * Returns a ref callback for the sentinel element. Render the sentinel only while more results
 * exist: when it unmounts the observer is disconnected, which is what stops the loading.
 *
 * `rearmKey` must change identity whenever content is appended. Pass the list itself, not its
 * length: the length stays put if an appended page turns out to be all duplicates. An observer
 * only reports *changes* in intersection, so if the sentinel is still on screen after a load
 * (short page, tall viewport) nothing would fire again. Re-creating the observer forces a fresh
 * initial report.
 */
export function useInfiniteScroll(onIntersect: () => void, rearmKey: unknown) {
  const [sentinel, setSentinel] = useState<Element | null>(null)
  const onIntersectRef = useRef(onIntersect)

  useEffect(() => {
    onIntersectRef.current = onIntersect
  })

  useEffect(() => {
    if (sentinel === null) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) onIntersectRef.current()
      },
      { rootMargin: ROOT_MARGIN },
    )
    observer.observe(sentinel)
    return () => observer.disconnect()
  }, [sentinel, rearmKey])

  return setSentinel
}
