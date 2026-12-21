import { ref, watch, onScopeDispose } from 'vue'
import { LOCALE_LABELS } from '@/i18n/index.js'

/**
 * Subtitles for the native <video> player (contract: RVDPlatform
 * docs/FRONTEND_VIDEO_SUBTITLES_API.md).
 *
 * The .vtt is FETCHED and handed to the player as a blob: URL. A plain
 * <track src="https://media…"> would force `crossorigin` on the <video> and
 * then CORS on the mp4, which the media host does not send — the video would
 * stop playing. Only *.vtt has CORS. So: never `crossorigin` on the video.
 *
 * - Shown in the site language only; no file for that language → nothing.
 * - Any failure (network, CORS, 404) → the video plays without subtitles, silently.
 * - Re-loaded when the site language changes, the video changes, or playback starts.
 * - The viewer can turn them off with the player's CC button; that choice is
 *   kept for the language switches of the same video.
 *
 * @param {object} opts
 * @param {import('vue').Ref} opts.video     current video (mapped product, has `subtitles`)
 * @param {import('vue').Ref} opts.locale    UI locale
 * @param {import('vue').Ref} opts.active    true once the <video> element is on screen
 * @param {import('vue').Ref} opts.videoEl   template ref of the <video>
 */
export function useVideoSubtitles({ video, locale, active, videoEl }) {
  const track = ref(null) // { url (blob:), lang, label } | null
  let seq = 0
  let wanted = true       // false once the viewer switched them off
  let applying = false    // our own mode changes must not count as the viewer's

  function clear() {
    seq += 1
    if (track.value?.url) URL.revokeObjectURL(track.value.url)
    track.value = null
  }

  async function load() {
    clear()
    const lang = String(locale.value || '').toLowerCase()
    const entry = (video.value?.subtitles || []).find(s => s?.language === lang && s?.url)
    if (!active.value || !entry) return

    const mySeq = seq
    try {
      const res = await fetch(entry.url) // no credentials, no custom headers
      if (!res.ok) return
      const blob = await res.blob()
      if (mySeq !== seq) return // another video / language / unmount meanwhile
      track.value = {
        url: URL.createObjectURL(blob),
        lang,
        label: LOCALE_LABELS[lang] || lang.toUpperCase(),
      }
    } catch {
      // The video plays without subtitles.
    }
  }

  // A <track> added after the video has loaded is not reliably honoured via
  // `default`, so set the mode through the TextTrack API once it is in the DOM.
  function applyMode() {
    const el = videoEl.value
    if (!el?.textTracks) return
    applying = true
    for (const tt of Array.from(el.textTracks)) {
      if (tt.kind !== 'subtitles') continue
      tt.mode = track.value && tt.language === track.value.lang && wanted ? 'showing' : 'disabled'
    }
    applying = false
  }

  function onTracksChange() {
    if (applying || !track.value) return
    const tt = Array.from(videoEl.value?.textTracks || [])
      .find(x => x.kind === 'subtitles' && x.language === track.value.lang)
    if (tt) wanted = tt.mode === 'showing'
  }

  watch(
    () => [active.value, video.value?.id, String(locale.value || ''), video.value?.subtitles?.length ?? 0],
    load,
    { immediate: true }
  )

  // New video → the viewer's off-choice does not carry over.
  watch(() => video.value?.id, () => { wanted = true })

  watch(track, applyMode, { flush: 'post' })

  watch(videoEl, (el, old) => {
    old?.textTracks?.removeEventListener?.('change', onTracksChange)
    el?.textTracks?.addEventListener?.('change', onTracksChange)
  })

  onScopeDispose(() => {
    videoEl.value?.textTracks?.removeEventListener?.('change', onTracksChange)
    clear()
  })

  return { subtitleTrack: track, applySubtitleMode: applyMode }
}
