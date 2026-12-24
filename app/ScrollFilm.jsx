import { useEffect, useRef } from 'react'

export default function ScrollFilm({ time, source, poster, alt, reduced, onFrame }) {
  const videoRef = useRef(null)

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    let frame = 0
    const seek = () => {
      if (frame) return
      frame = requestAnimationFrame(() => {
        frame = 0
        const target = time.get()
        if (video.readyState && !video.seeking && Math.abs(video.currentTime - target) > 1 / 48) {
          video.currentTime = target
        }
      })
    }
    const unsubscribe = time.on('change', seek)
    video.addEventListener('loadedmetadata', seek)
    video.addEventListener('seeked', seek)
    seek()

    return () => {
      cancelAnimationFrame(frame)
      unsubscribe()
      video.removeEventListener('loadedmetadata', seek)
      video.removeEventListener('seeked', seek)
    }
  }, [time, reduced])

  function reportFrame(event) {
    const video = event.currentTarget
    if (!video.seeking && video.readyState >= 2) onFrame?.(video.currentTime)
  }

  return <>
    <img src={poster} alt={alt} />
    {!reduced && <video ref={videoRef} src={source} poster={poster} preload="auto"
      onLoadedData={onFrame && reportFrame} onSeeked={onFrame && reportFrame}
      playsInline muted disablePictureInPicture aria-hidden="true" />}
  </>
}
