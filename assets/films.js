import { styles } from './visual-styles.js'
import { demonstrations } from './demonstrations.js'

export const categories = ['all', 'style', 'camera', 'cut', 'atelier', 'shot']
export const genres = ['any', 'realism', 'paint', 'craft', 'animation']
export const trailer = 'media/fivestars/FIVE_STARS_Trailer_720p.mp4'
const id = n => String(n).padStart(2, '0')

// Shot studies written from the published films, kept distinct from the archive prompts.
const study = [
  'Hold a tight two-plane composition in a wet salvage capsule. A diver on the left aims a torch into a porthole on the right. One enormous lid lifts outside the glass. Keep the water blue-black, the torch warm and the skin tactile. Let labored breathing and hull strain give way to a single low pressure pulse as the pupil fixes on him.',
  'Track a courier in a yellow coat running right across a wet roof. She glances back and leaps across an alley of neon signs. Let the camera run with her, retaining gouache strokes in the cyan reflections and magenta skyline. Sync each splash with her steps, then drop the footfalls at takeoff and let the rain continue.',
  'Lock the camera on a white rectangular arch reflected in a pale salt flat. A slender black figure reaches toward a suspended cobalt cube. One blue ripple opens underfoot. Draw in precise ink outlines and large flat shapes, with generous negative space. A dry footstep, a single glass resonance at contact, then silence.',
  'Frame a small astronaut beneath two ringed planets on a lavender crystal dune. The figure stops as ribbons of colored light spiral upward from the sand. Keep a wide, still horizon, crisp fine ink contours and pastel flats. Let grains tick against the suit, growing into an airy upward sweep in time with the ribbons.',
  'Look down on a miniature steam train crossing a snowy stone viaduct. A segmented mechanical arm arcs up from the valley, curls over the track and lifts one carriage. Keep the camera fixed and only the central strip in focus, like a tilt-shift macro photograph. Time the tiny axle clacks to the bridge, followed by a servo whine and a soft uncoupling click.',
  'In a sunlit abandoned tea shop, an orange box robot raises a petrified drink while a tall ivory robot leans in and scans it. Compose a medium two-shot with warm worn enamel, tiny scratches and stylized three-dimensional proportions. A loose pearl rattles in the cup, then a narrow electric buzz follows the cyan beam. Hold for a dry comic beat.',
  'Frame a long angular detective on a timber pier to the left, holding a kerosene lamp toward opaque green fog. A ruined ship’s bow slowly materializes to the right. Preserve visible palette-knife strokes in both fog and wood. Let the wick flutter and planks creak underfoot. Introduce a much deeper wooden groan before the bow appears.',
  'A hand-sculpted creature lifts a saucepan lid in an attic kitchen. Curl steam around its fingerprinted fingers and reveal little eyes inside the pot. Use a close tabletop view, warm candlelight against cold moonlight, shallow focus and stepped clay animation. Sync the lid scrape with the first lift, then let the bubbling stop as the creature peers inside.',
  'Stage an arm-wrestling match between a scarred man and a weathered military machine at a basement table. Hold a low, centered two-shot as the elbow of the machine flares, sending sparks into the tabletop below their locked hands. Use heavy variable black outlines, angular crosshatching and dirty olive cel colors. Build tension with strained breath, a grinding joint and one sharp metal snap.',
  'Keep a lone diver suspended on the left of a dark underwater cavern. A vast translucent jellyfish drifts in from the right, thin electric-blue filaments trailing behind. Let only the organism light the floating particles and the edge of the helmet. Pair the slow pulse with muffled water pressure and sparse bubbles from the diver.',
  'In a rainy clockmaker’s loft, a lanky old artisan turns a tiny key in a steel raven. The bird opens both wings and scatters the drawings on his bench. Keep tactile wool, brushed metal, sculpted faces and soft window light in a medium shot. Count down with ratchet clicks, then release the spring into a loud flutter of paper.',
  'Begin close on the wet gold mask and gemstone strands of a dancer looking straight into the lens. She turns once, scattering bright drops across a loose oil-painted forest. Let shallow focus carry from the eyes through the arcing water and back. Time a delicate chain rattle to the turn and a fine spray to the final gesture.',
  'Follow a black motorcycle silhouette along a broken flyover. The rider clears the gap, leaving a cyan light trail against one broad scarlet streak. Keep hard geometric edges over a charcoal storm sky and visible dry-brush marks in the smoke. Build the engine pitch on approach, lose tire noise in midair, then let a rush of air carry the rider toward the far edge.',
  'A sleepy, thin-limbed office worker holds an empty mug beside a gleaming coffee machine. Mechanical arms suddenly spray coffee over his face. Hold a level medium shot, soft vinyl proportions, pastel cabinetry and warm morning light. Sync a bright switch click to the first arm, then let the sputtering jet interrupt the quiet kitchen.',
]

// Source frame intervals are half-open. Playback seeks within the existing trailer.
const breakdown = [
  [110, 394, 'Keep two weathered toy-like robots on opposite sides of a tea-shop table. The short robot lifts a fossilized drink and the tall mint robot scans it with cyan lines. Hold a medium two-shot in warm window light. Carry the room tone through the exchange, sync a small cup rattle to the lift and let the scan buzz cut off as the light vanishes.'],
  [413, 676, 'In a sunlit abandoned café, place two robots at either edge of a medium-wide frame. A pink holographic drink rises from the counter between them, turns and greets the pair. Preserve the negative space above the counter and the dusty backlight. Start with an electronic chime, bring in a bright service voice, and keep both robot reactions quiet.'],
  [676, 917, 'Hold an empty wall in a ruined bubble-tea shop. A scuffed yellow delivery robot bursts through, rights itself on a damaged leg and faces the camera. Keep the entrance centered inside the opening, afternoon light cutting through suspended dust. Lead with a sharp impact, then let debris fall and a servo struggle beneath the urgent voice.'],
  [933, 1206, 'Place a small cream robot between a mint archivist and a yellow courier. A warm order projection unfurls in the air as all three lean toward it. Move slowly closer, keeping the triangular blocking clear. Cast amber reflections across the worn paint. Thin the room tone as a recorded human voice begins, leaving space for the final words.'],
  [1206, 1492, 'Start down the center of an overgrown, pastel shopping street. Rise and pull back in one continuous movement as signs wake in a chain reaction, revealing the scale of a mistaken renewal. Keep the vanishing point stable in daylight. Cascade relay clicks down the street under a single overly cheerful public announcement.'],
  [1492, 1745, 'Follow two small robots down a deserted shopping street, then cut closer to the square cream robot as its blue eyes contract in disbelief. Keep the mint companion on the same side of the axis. Hold the reaction before the retort. Let footsteps carry across the cut, pause briefly and land the line over one last comic mechanical gesture.'],
]

export const films = [
  ...styles.map((style, index) => ({
    ...style, key: 'reel-' + style.id, type: 'style', index,
    video: `media/videos/style_${style.id}.mp4`,
    poster: `assets/stills/style_${style.id}.webp`,
    thumb: `media/thumbs/style_${style.id}.jpg`,
    seconds: 8,
    lesson: `8-second shot, 16:9, 24 fps. ${study[index]} Natural sound, no score or captions.`,
  })),
  ...demonstrations,
  ...breakdown.map(([start, end, promptEn], index) => ({
    key: 'shot-' + id(index + 1), type: 'shot', index, id: id(index + 1), video: trailer,
    poster: `assets/stills/shot_${id(index + 1)}.webp`,
    start: start / 24, end: end / 24, seconds: (end - start) / 24,
    promptEn: `Stylized 3D animation, 16:9, 24 fps, ${((end-start)/24).toFixed(1)} seconds. ${promptEn}`,
  })),
]
films.forEach((film, index) => { film.number = id(index + 1) })
export const specials = [
  { key:'previz', video:'media/demos/previz/previz.mp4', seconds:10, poster:'media/demos/previz/previz.webp' },
  { key: 'showreel', video: 'media/LDR_14_Styles_8s_Showreel.mp4', seconds: 113, poster: films[0].poster },
  { key: 'trailer', video: trailer, seconds: 73, poster: 'media/fivestars/stills/still_act1.jpg' },
]

export function localFilm(key, pack) {
  const film = films.find(f => f.key === key) || specials.find(f => f.key === key)
  if (!film) return
  const { theatre: t } = pack
  if (film.type === 'style') return { ...film, ...pack.styles[film.index] }
  if (film.type === 'shot') return {
    ...film, title: t.shots[film.index], note: t.lessons[film.index], source: t.caseTitle + ' · ' + t.excerpt,
  }
  if (film.key === 'previz') return { ...film, title:t.stageClip, note:t.reconstructed }
  if (film.key === 'showreel') return { ...film, title: t.reelTitle, note: pack.modals.showreelDesc }
  if (film.key === 'trailer') return { ...film, title: t.caseTitle, note: pack.pipeline.caseSynopsis }
  return { ...film, title: t[film.type + 'Titles'][film.index], note: t[film.type + 'Notes'][film.index] }
}

// One return path per film. This data stays independent from the lazy 3D renderer.
export function roomForFilm(film) {
  let number
  if (film.type === 'style' || film.type === 'atelier') number = 2
  if (film.type === 'camera') number = [5,5,5,5,5,5,5,5,12,6][film.index]
  if (film.type === 'cut') number = [14,14,13,13,13,14][film.index]
  // Props, premise, entrance, storyboard message, reversal, reaction.
  if (film.type === 'shot') number = [3,1,7,4,1,7][film.index]
  return number ? 'room-' + id(number) : null
}
