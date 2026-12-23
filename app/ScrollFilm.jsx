import { useEffect, useRef } from 'react'

export default function ScrollFilm({ time, source, poster, alt, reduced }) {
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

  return <>
    <img src={poster} alt={alt} />
    {!reduced && <video ref={videoRef} src={source} poster={poster} preload="auto"
      playsInline muted disablePictureInPicture aria-hidden="true" />}
  </>
}
