/** Every sound effect in the game. Each one lives at public/sounds/<name>.mp3 (copied from sts-game). */
export type SoundName = 'card-play' | 'card-discard' | 'counter-change' | 'counter-lose' | 'counter-win'

/**
 * One shared Web Audio context, unlocked by the first tap or key press. Phones block sounds that don't
 * start directly inside a tap (the manager plays on a timer), but once the context is unlocked, any
 * later sound may play.
 */
let context: AudioContext | null = null

function getContext(): AudioContext | null {
  if (typeof window === 'undefined' || !window.AudioContext) return null
  context ??= new AudioContext()
  return context
}

function unlock() {
  const ctx = getContext()
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {})
}

if (typeof window !== 'undefined') {
  for (const event of ['pointerdown', 'touchend', 'keydown']) window.addEventListener(event, unlock, { passive: true })
}

const buffers = new Map<SoundName, Promise<AudioBuffer | null>>()

/** Loads a sound once. A missing or unreadable file gives null: the game just stays quiet. */
function load(name: SoundName): Promise<AudioBuffer | null> {
  let buffer = buffers.get(name)
  if (!buffer) {
    buffer = (async () => {
      const ctx = getContext()
      if (!ctx) return null
      try {
        const response = await fetch(`/sounds/${name}.mp3`)
        return response.ok ? await ctx.decodeAudioData(await response.arrayBuffer()) : null
      } catch {
        return null
      }
    })()
    buffers.set(name, buffer)
  }
  return buffer
}

/** Load sounds ahead of time, so the first one plays without a delay. */
export function preloadSounds(names: SoundName[]) {
  names.forEach(load)
}

/** A sound that couldn't start within this long (ms) is dropped rather than played late. */
const MAX_LATE_MS = 500

/**
 * Play a sound. Sounds may overlap: each call gets its own source. The manager can play before your first
 * tap, while sound is still blocked; that sound is skipped, so it doesn't go off when you do tap.
 */
export function playSound(name: SoundName) {
  const ctx = getContext()
  if (!ctx) return
  const asked = performance.now()
  Promise.all([load(name), ctx.resume()]).then(([buffer]) => {
    if (!buffer || performance.now() - asked > MAX_LATE_MS) return
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.connect(ctx.destination)
    source.start()
  }, () => {})
}
