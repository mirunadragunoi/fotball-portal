/**
 * Static teaser content shown on the homepage Featured sections when the
 * visitor is NOT authenticated. The backend gates /football/products with
 * access_code, so anonymous users can't pull the live catalogue — this is
 * the fallback so the homepage doesn't look empty.
 *
 * Games: snapshot of December 2026 — our own HTML5 football catalogue
 * (jocuri_html, release v1.2), which replaced every licensed HTML5 and Android
 * game on Nation Foot (portal 80) and Goal Plaza (portal 81). After login the
 * teaser links to /games/<id>, so `id` MUST be the real store.product id.
 * Titles stay in English in every locale; posters are square 480x480.
 *
 * Videos: snapshot taken from Goalplaza on 2026-06-08 (unchanged).
 *
 * When the catalogue changes, refresh this list manually.
 */

const GAME_COLORS = ['#00C853', '#FF6F00', '#2979FF', '#7C4DFF']

// TODO(html5-v1.2): each `id` below is a PLACEHOLDER (the product code, kept
// unique so card keys/links stay distinct). Replace it with the real
// store.product id once the v1.2 games are imported into the database —
// until then a logged-in click lands on an unknown id and GameDetailView
// falls back to /games. Get the ids with (read-only):
//   SELECT id, code, title FROM store.product
//   WHERE code IN ('hNvyeS2Z','VsW0xm8u','HeFOF2Hu','fP6QRbQR');
// and set id: '<id>' for the matching code. Do not deploy before this.

export const SAMPLE_GAMES = [
  {
    id: 'hNvyeS2Z', // TODO(html5-v1.2): placeholder — real store.product.id for code hNvyeS2Z
    slug: 'hNvyeS2Z',
    title: 'Sand Volley',
    description: 'Play footvolley over a low beach net against a computer rival: return a high ball at once, or build a low one up into a smash.',
    thumbnail: 'https://media.rvdhub.com/games4/hNvyeS2Z/art/thumb_480.png',
    platform: ['html5'],
    rating: 0,
    category: 'HTML5',
    color: GAME_COLORS[0],
    productType: 1,
  },
  {
    id: 'VsW0xm8u', // TODO(html5-v1.2): placeholder — real store.product.id for code VsW0xm8u
    slug: 'VsW0xm8u',
    title: 'Valley Cup',
    description: "Lead your club through a three-round knockout cup of key moments, and spend your squad's energy pips with care, because they carry to the final.",
    thumbnail: 'https://media.rvdhub.com/games4/VsW0xm8u/art/thumb_480.png',
    platform: ['html5'],
    rating: 0,
    category: 'HTML5',
    color: GAME_COLORS[1],
    productType: 1,
  },
  {
    id: 'HeFOF2Hu', // TODO(html5-v1.2): placeholder — real store.product.id for code HeFOF2Hu
    slug: 'HeFOF2Hu',
    title: 'Twelve Yards',
    description: 'Shoot and keep in a penalty shootout against the computer, where a printed tally board of every past kick shows the habits you both give away.',
    thumbnail: 'https://media.rvdhub.com/games4/HeFOF2Hu/art/thumb_480.png',
    platform: ['html5'],
    rating: 0,
    category: 'HTML5',
    color: GAME_COLORS[2],
    productType: 1,
  },
  {
    id: 'fP6QRbQR', // TODO(html5-v1.2): placeholder — real store.product.id for code fP6QRbQR
    slug: 'fP6QRbQR',
    title: 'Cage Duel',
    description: 'Take on a computer rival one against one in a voxel futsal cage on a rooftop, and bank the ball off the walls to get round him.',
    thumbnail: 'https://media.rvdhub.com/games4/fP6QRbQR/art/thumb_480.png',
    platform: ['html5'],
    rating: 0,
    category: 'HTML5',
    color: GAME_COLORS[3],
    productType: 1,
  },
]

const VIDEO_TONES = ['dark', 'pitch', 'warm', 'cool']

export const SAMPLE_VIDEOS = [
  {
    id: '1090',
    slug: 'amazing-penalty-saves',
    title: 'Amazing Penalty Saves',
    thumbnail: 'https://media.rvdhub.com/videos/images783/Amazing+Penalty+Saves.JPG',
    category: 'Highlights',
    duration: '',
    publishedAt: '',
    tone: VIDEO_TONES[0],
    productType: 5,
  },
  {
    id: '1091',
    slug: 'artist-defenders',
    title: 'Artist Defenders',
    thumbnail: 'https://media.rvdhub.com/videos/images783/Artist+Defenders.JPG',
    category: 'Skills',
    duration: '',
    publishedAt: '',
    tone: VIDEO_TONES[1],
    productType: 5,
  },
  {
    id: '1092',
    slug: 'awful-misses-premier-league',
    title: 'Awful Misses',
    thumbnail: 'https://media.rvdhub.com/videos/images783/Awful+Misses+Premier+League.JPG',
    category: 'Funny',
    duration: '',
    publishedAt: '',
    tone: VIDEO_TONES[2],
    productType: 5,
  },
  {
    id: '1093',
    slug: 'beautiful-moments-of-respect',
    title: 'Beautiful Moments Of Respect',
    thumbnail: 'https://media.rvdhub.com/videos/images783/Beautiful+Moments+Of+Respect.JPG',
    category: 'Classic',
    duration: '',
    publishedAt: '',
    tone: VIDEO_TONES[3],
    productType: 5,
  },
]
