import { useCallback, useEffect, useState } from 'react'
import type { RefObject } from 'react'

export type GuideLanguage = 'de' | 'en'

export default function CybermouseGuide({
  audio,
  active,
  language,
  onLanguageChange,
  onActivate,
}: {
  audio: RefObject<HTMLAudioElement | null>
  active: boolean
  language: GuideLanguage
  onLanguageChange: (lang: GuideLanguage) => void
  onActivate: () => void
}) {
  const [playing, setPlaying] = useState(false)

  const stop = useCallback(() => {
    const player = audio.current
    if (!player) return
    player.pause()
    player.load()
    setPlaying(false)
  }, [audio])

  const play = useCallback(async () => {
    const player = audio.current
    if (!player) return
    try {
      await player.play()
    } catch {
      // Autoplay or abort errors are ignored silently; user can click Start
    }
  }, [audio])

  // Auto-start audio when assistant becomes active, auto-stop when leaving
  useEffect(() => {
    if (active) {
      void play()
    } else {
      stop()
    }
  }, [active, language, play, stop])

  function handleLanguage(next: GuideLanguage) {
    if (next === language) return
    stop()
    onLanguageChange(next)
  }

  return (
    <section className="hall-guide" aria-label="Sprachausgabe Cybermouse">
      <audio
        ref={audio}
        preload="metadata"
        src={'/experience/cybermouse-' + language + '.mp3'}
        data-language={language}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
      />
      <div className={'hall-guide-bar' + (active ? ' is-active' : '')} role="toolbar" aria-label="Steuerung Sprachausgabe">
        <button
          type="button"
          className="hall-guide-btn hall-guide-name"
          aria-pressed={active}
          onClick={onActivate}
          title="Zu Cybermouse schweben und aktivieren"
        >
          Cybermouse
        </button>
        <span className="hall-guide-sep" aria-hidden="true" />
        <button
          type="button"
          className="hall-guide-btn"
          aria-pressed={playing}
          onClick={() => {
            if (!active) onActivate()
            else void play()
          }}
        >
          Start
        </button>
        <button
          type="button"
          className="hall-guide-btn"
          disabled={!playing}
          onClick={stop}
        >
          Stop
        </button>
        <span className="hall-guide-sep" aria-hidden="true" />
        <button
          type="button"
          className="hall-guide-btn"
          aria-pressed={language === 'de'}
          onClick={() => handleLanguage('de')}
        >
          DE
        </button>
        <button
          type="button"
          className="hall-guide-btn"
          aria-pressed={language === 'en'}
          onClick={() => handleLanguage('en')}
        >
          EN
        </button>
      </div>
    </section>
  )
}
