import { Player } from '@remotion/player'
import { useReducedMotion } from 'motion/react'
import { FILM, SwapFilm } from './SwapFilm'

export default function SwapFilmPlayer() {
  const reduced = useReducedMotion()
  return (
    <Player
      component={SwapFilm}
      durationInFrames={FILM.durationInFrames}
      fps={FILM.fps}
      compositionWidth={FILM.width}
      compositionHeight={FILM.height}
      style={{ width: '100%', aspectRatio: '16 / 9' }}
      autoPlay={!reduced}
      loop
      controls={!!reduced}
      clickToPlay
      acknowledgeRemotionLicense
    />
  )
}
