import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Usage } from '../types'

const usage = atom({ plugin: 'chibi-buddy', key: 'usage' } as const, null)
const isHappy = atom({ plugin: 'chibi-buddy', key: 'isHappy' } as const, false)
const isHidden = atom({ plugin: 'chibi-buddy', key: 'isHidden' } as const, false)

type Mood = 'chill' | 'ok' | 'worried' | 'panic'
type Activity = 'wander' | 'thinking' | 'happy'

const HAPPY_MS = 5000

function moodFor(u: Usage): Mood {
  if (u === null) return 'chill'
  if (u.percentUsed >= 95) return 'panic'
  if (u.percentUsed >= 80) return 'worried'
  if (u.percentUsed >= 50) return 'ok'
  return 'chill'
}

function tightest(limits: readonly { kind: string; percentUsed: number; resetsAt?: string }[]): Usage {
  if (limits.length === 0) return null
  const top = limits.reduce((a, b) => (b.percentUsed > a.percentUsed ? b : a))
  return { kind: top.kind, percentUsed: top.percentUsed, resetsAt: top.resetsAt }
}

function windowName(kind: string): string {
  if (kind === 'five_hour') return '5-hour'
  if (kind === 'seven_day') return 'weekly'
  if (kind === 'spend_limit') return 'spend'
  return kind
}

function resetsIn(resetsAt: string | undefined, now: number): string {
  if (!resetsAt) return ''
  const at = Date.parse(resetsAt)
  if (!Number.isFinite(at) || at <= now) return ''
  const mins = Math.round((at - now) / 60000)
  const h = Math.floor(mins / 60)
  const m = mins % 60

  return h > 0 ? ` Resets in ${h}h ${m}m.` : ` Resets in ${m}m.`
}

// ---------- the sprite ----------

// ---- pixel sprite: a 48 x 64 grid, each cell PX units square ----
// BASE and the limb stamps are generated: hair, head and body as shapes with a 1-pixel outline.

const PX = 1.5
const COLS = 48
const ROWS = 64

const PAL: Record<string, string> = {
  O: '#A9461C', // hair outline
  h: '#F07A38', // hair
  H: '#FBA766', // hair shine / flower
  d: '#D6602A', // hair shade
  s: '#FFE8DA', // skin
  S: '#E3A68E', // skin outline
  b: '#F6A094', // blush
  e: '#4A2412', // eye / line
  A: '#A65A14', // dark iris
  a: '#EB9A2C', // amber iris
  w: '#FFFFFF',
  k: '#2A2120', // black
  c: '#FBF1E0', // cream dress
  C: '#DCC6A4', // cream outline
  f: '#F27A2E', // orange
  p: '#FFF3CF', // pearl
  g: '#E8B14A', // gold
  r: '#F6E4B8', // ribbon
  m: '#D2524C', // mouth
  t: '#9AD6F7', // tears / sweat
  T: '#5AA8DA', // tear outline
}

const BASE = [
  '................................................',
  '.........................OOOO...................',
  '........................OhhhhO..................',
  '.......................OhhOOOhO.................',
  '......................OhhO...OhO................',
  '......................OhO.....OO................',
  '.......................OhO....O.....OO.OO.......',
  '.......................OhhOOOO.....OHHOHHO......',
  '..................OOOOOOhOOOOO....OOHHHHHOO.....',
  '...............OOOOOOOOOOOOOOOOOO.OHHpppHHO.....',
  '.............OOOOOhhhhhOhOhhhhOOOOOOHpgpHO......',
  '............OOhhhhhhhhhOOOhhhhhhhhOHHpppHHO.....',
  '...........OOhhhHHHhhhhhhhhhhhhhhhOOHHHHHOO.....',
  '..........OOhhHHhhhhhhhhhhhhhhhhhhhOHHOHHO......',
  '.........OhhhHhhhhhhhhhhhhhhhhhhhhhhOOOOO.......',
  '........OhhhHhhhhhhhhOhhhhhhhhhhhhhkkkOO.kkk....',
  '........OhhhhhhhhhhhOsOhhhhOOhhhhhhkkkkfkkkk....',
  '.......OOhhhhhhOhhhhOdOhhhOsdOhhhOhkkkOkOkkk....',
  '.......OOhhhhhOsOhhOsdOhhhOsdOhhOsdhhCkrk.CrrC..',
  '......OhOhhhhhOsOhhOsssOhOsssOhhOsdhhCrrCOCrrC..',
  '......OhOhOOhOsssOhOsssOhOssssOOssOhOCrrCOCrrC..',
  '......OhOOhhOOsssOOsssssOsssssOOsssOOCrrCOCrrC..',
  '......OhOOhhOOsssOOsssssOsssssOOsssOOCrrCOCrrC..',
  '......OhOOhhOssssssssssssssssssssssOhCrrCOCrrC..',
  '......OhOhhhOssssssssssssssssssssssOhCrrCOCrrC..',
  '......OhOhhhOssssssssssssssssssssssOhCrrCOCrrC..',
  '.....OhhOhhhOssssssssssssssssssssssOhCrrChOCrrC.',
  '.....OhhOhhhOssssssssssssssssssssssOhCrCChOCrCC.',
  '.....OhhOhhhOssssssssssssssssssssssOhChOChO.C.C.',
  '.....OhhOhhhOssssssssssssssssssssssOhhhOhhO.....',
  '.....OhhOhhhOssssssssssssssssssssssOhhhOhhO.....',
  '....OhhhOhhhOssssssssssssssssssssssOhhhOhhhO....',
  '....OhhhOhhOssssssssssssssssssssssssOhhOhhhO....',
  '....OhhhOhhOSssssssssssssssssssssssSOhhOhhhO....',
  '....OhhhOhhOhSssssssssssssssssssssShOhhOhhhO....',
  '....OhhhOhhOhhSssssssssssssssssssShhOhhOhhhO....',
  '....OhhhOhhOhhhSSssssssssssssssSShhhOhhOhhhO....',
  '....OhhhOhhOhhhhhSSssssssssssSShhhhhOhhOhhhO....',
  '....OhhhOhhOhhhhhhhSSSSSSSSSShhhhhhhOhhOhhhO....',
  '....OhhOhhhOhhhhhhCCCsssssCCCChhhhhhOhhhOhhO....',
  '....OhhOhhOhhhhhCCCCCCCffCCCCCCChhhhhOhhOdhO....',
  '.....OhOhhOhhhhhCcckkkffffkkcccChhhhhOhhOdO.....',
  '.....OhOhhOhhhhhCcckkkffgfkkcccChhhhhOhhOdO.....',
  '.....OhOhOhhhhhCcccccccffcccccccChhhhOhhOdO.....',
  '.....OhOhOhhhhhkkkkkkkkkkkkkkkkkChhhhhOhOdO.....',
  '.....OhdOOhhhhhkkkkkkkkkkkkkkkkkkhhhhhOOhdO.....',
  '.....OhdhOhhhhhkkkkkgkkkkkkkgkkkkhhhhhOdhdO.....',
  '.....OhdhdhhhhhkkkkkkkkkkkkkkkkkkhhhhhhdhdO.....',
  '.....OhdhdhhhhCkkkcccccccfffcckkkChhhhhdhdO.....',
  '....OhhdhdhhhhkkkccccccccfffccckkkhhhhhdhdhO....',
  '....OhhdhkkhffkkkccccccccffffcckkkffhkhdhdhO....',
  '....OhhdhkkffgfkkccccccccffffcckkffgfkhdhdhO....',
  '...OhhhhhkkhffkkcccccccccffffcckkkffhkhdhhhhO...',
  '...OhhhhhdhhkgkkccccccccccfffccckkkghhhdhhhhO...',
  '...OhhhhhdOCkgkkccccccccccfffccckkkgCOhdhhhhO...',
  '....OhhhhO.kkkkcccccccccccffffccckkkk.OdhhhO....',
  '.....OhhO.CkkkkgcgcgcgcgcgffffcgckkkkC.OhhO.....',
  '.....OhO.CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC.OhO.....',
  '......O..CwwwwwwwwwwwwwwwwwwwwwwwwwwwwC..O......',
  '..........C.C.C.C.C.C.C.C.C.C.C.C.C.C.C.........',
  '................................................',
  '................................................',
  '................................................',
  '................................................',
]

type Px = [number, number, string]

/** Cells of a small map placed with its top-left at (x0, y0); '.' is see-through. */
function stamp(x0: number, y0: number, rows: string[]): Px[] {
  const out: Px[] = []
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const ch = row[x] ?? '.'
      if (ch !== '.') out.push([x0 + x, y0 + y, ch])
    }
  })

  return out
}

/** Draw cells as rects, merging horizontal runs of one colour. */
function paint(cells: Px[]): string {
  const sorted = [...cells].sort((p, q) => p[1] - q[1] || p[0] - q[0])
  let out = ''
  let run: { x: number; y: number; ch: string; n: number } | null = null
  const flush = () => {
    if (run) out += `<rect x="${run.x * PX}" y="${run.y * PX}" width="${run.n * PX}" height="${PX}" fill="${PAL[run.ch] ?? run.ch}"/>`
  }
  for (const [x, y, ch] of sorted) {
    if (run && run.y === y && run.ch === ch && run.x + run.n === x) {
      run.n += 1
    } else {
      flush()
      run = { x, y, ch, n: 1 }
    }
  }
  flush()

  return out
}

const at = (x: number, y: number, ch: string): Px => [x, y, ch]

const BODY = paint(stamp(0, 0, BASE))
const LIMBS_A = stamp(11, 40, ['...CCC..............CCC...', '..CcccC............CcccC..', '..CcccC............CcccC..', '..CccC..............CccC..', '..CccC..............CccC..', '.CcccC..............CcccC.', '.CccC................CccC.', '.CccC................CccC.', '.CccC................CccC.', 'CcccC................CcccC', 'CSSC..................CSSC', 'SssS..................SssS', 'SssS..................SssS', '.SS....................SS.', '..........................', '..........................', '..........................', '.........C......C.........', '........CwC....CwC........', '........CwC....CwC........', '........CwC....CwC........', '.......kkkkk..kkkkk.......', '.......kkkkk..kkkkk.......', '.......kkkkk..kkkkk.......'])
const LIMBS_B = stamp(9, 40, ['.....CCC..............CCC.....', '....CcccC............CcccC....', '....CcccC............CcccC....', '...CcccC..............CcccC...', '...CcccC..............CcccC...', '..CcccC................CcccC..', '..CccC..................CccC..', '.CcccC..................CcccC.', 'CcccC....................CcccC', 'CSScC....................CcSSC', 'SssS......................SssS', 'SssS......................SssS', '.SS........................SS.', '..............................', '..............................', '..............................', '..............................', '..........C........C..........', '.........CwC......CwC.........', '........CwwC......CwwC........', '........CwC........CwC........', '......kkkkk.......kkkkk.......', '......kkkkk.......kkkkk.......', '......kkkkk.......kkkkk.......'])
const LIMBS_HAPPY = stamp(6, 33, ['.CC..............................CC.', 'CSSCC..........................CCSSC', 'SssScC........................CcSssS', 'SssSccC......................CccSssS', '.SSccccC....................CccccSS.', '...CccccC..................CccccC...', '....CccccC................CccccC....', '.....CccccC..............CccccC.....', '......CccccC............CccccC......', '.......CcccC............CcccC.......', '........CCC..............CCC........', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '....................................', '..............C......C..............', '.............CwC....CwC.............', '.............CwC....CwC.............', '.............CwC....CwC.............', '............kkkkk..kkkkk............', '............kkkkk..kkkkk............', '............kkkkk..kkkkk............'])
const LIMBS_THINK = stamp(11, 35, ['...............CC.......', '..............CccC......', '..............CSScC.....', '..............SssScCC...', '..............SssScccC..', '...CCC.........SSCccccC.', '..CcccC...........CccccC', '..CcccC............CcccC', '..CccC..............CCC.', '..CccC..................', '.CcccC..................', '.CccC...................', '.CccC...................', '.CccC...................', 'CcccC...................', 'CSSC....................', 'SssS....................', 'SssS....................', '.SS.....................', '........................', '........................', '........................', '.........C......C.......', '........CwC....CwC......', '........CwC....CwC......', '........CwC....CwC......', '.......kkkkk..kkkkk.....', '.......kkkkk..kkkkk.....', '.......kkkkk..kkkkk.....'])
const BUBBLE = stamp(37, -18, ['........CCCCC........', '....CCCCwwwwwCCCC....', '..CCwwwwwwwwwwwwwCC..', '.CwwwwwwwwwwwwwwwwwC.', 'CwwwwwwwwwwwwwwwwwwwC', 'CwwwwwwwwwwwwwwwwwwwC', 'CwwwwwwwwwwwwwwwwwwwC', '.CwwwwwwwwwwwwwwwwwC.', '..CCwwwwwwwwwwwwwCC..', '....CCCCwwwwwCCCC....', '........CCCCC........'])

const EYE_L = 14
const EYE_R = 29
const openEye = (x: number): Px[] => stamp(x, 24, ['.eeee', 'eAAww', 'eAAwa', 'eAAaa', 'eAaaa', 'eaaaa', '.aaa.'])
const OPEN_EYES = openEye(EYE_L).concat(openEye(EYE_R))
const LIDS = stamp(EYE_L, 27, ['eeeee']).concat(stamp(EYE_R, 27, ['eeeee']))
const CONTENT_EYES = stamp(EYE_L, 27, ['e...e', '.eee.']).concat(stamp(EYE_R, 27, ['e...e', '.eee.']))
const HAPPY_EYES = stamp(EYE_L, 26, ['.eee.', 'e...e']).concat(stamp(EYE_R, 26, ['.eee.', 'e...e']))
const BLUSH = stamp(12, 31, ['bbb']).concat(stamp(33, 31, ['bbb']))

const MOUTHS = {
  smile: stamp(22, 32, ['e..e', '.ee.']),
  grin: stamp(22, 32, ['eeee', 'emme', '.mm.']),
  o: stamp(23, 33, ['mm', 'mm']),
  frown: stamp(22, 33, ['.ee.', 'e..e']),
  gasp: stamp(22, 32, ['.ee.', 'emme', 'emme', '.ee.']),
}

const DROP = ['.T.', 'TtT', 'ttt', '.t.']

function face(mood: Mood, activity: Activity): string {
  const cells: Px[] = [...BLUSH]
  let eyes = ''
  if (activity === 'happy') cells.push(...HAPPY_EYES, ...MOUTHS.grin)
  else if (mood === 'chill' && activity === 'wander') cells.push(...CONTENT_EYES, ...MOUTHS.smile)
  else {
    cells.push(...LIDS)
    eyes = `<g class="blink">${paint(OPEN_EYES)}</g>`
    const m = activity === 'thinking' ? MOUTHS.o : mood === 'panic' ? MOUTHS.gasp : mood === 'worried' ? MOUTHS.frown : MOUTHS.smile
    cells.push(...m)
  }
  if (activity !== 'happy' && (mood === 'worried' || mood === 'panic')) cells.push(at(15, 31, 't'), at(15, 32, 't'), at(15, 33, 'T'))
  if (activity !== 'happy' && mood === 'panic') cells.push(at(32, 31, 't'), at(32, 32, 't'), at(32, 33, 'T'))

  return paint(cells) + eyes
}

function extras(mood: Mood, activity: Activity): string {
  let out = ''
  if (activity !== 'happy' && (mood === 'worried' || mood === 'panic')) {
    out += `<g class="sweat">${paint(stamp(44, 20, DROP))}</g>`
  }
  if (activity !== 'happy' && mood === 'panic') {
    out += `<g class="sweat s2">${paint(stamp(1, 22, DROP))}</g>`
  }
  if (activity === 'thinking') {
    out +=
      paint(BUBBLE) +
      paint(stamp(36, -6, ['CC', 'Cw', '.C'])) +
      paint(stamp(34, -3, ['C'])) +
      `<g class="dot d1">${paint(stamp(41, -14, ['fff', 'fff', 'fff']))}</g>` +
      `<g class="dot d2">${paint(stamp(46, -14, ['fff', 'fff', 'fff']))}</g>` +
      `<g class="dot d3">${paint(stamp(51, -14, ['fff', 'fff', 'fff']))}</g>`
  }
  if (activity === 'happy') {
    const plus = ['..g..', '..g..', 'ggwgg', '..g..', '..g..']
    const big = ['...f...', '...f...', '..fHf..', 'ffHwHff', '..fHf..', '...f...', '...f...']
    out +=
      `<g class="tw t1">${paint(stamp(-6, 12, plus))}</g>` +
      `<g class="tw t2">${paint(stamp(46, 2, big))}</g>` +
      `<g class="tw t3">${paint(stamp(46, 36, plus))}</g>` +
      `<g class="tw t2">${paint(stamp(-8, 40, plus))}</g>`
  }

  return out
}

function girl(mood: Mood, activity: Activity): string {
  let limbs: string
  if (activity === 'wander') {
    limbs = `<g class="fA">${paint(LIMBS_A)}</g><g class="fB">${paint(LIMBS_B)}</g>`
  } else {
    limbs = paint(activity === 'happy' ? LIMBS_HAPPY : LIMBS_THINK)
  }

  return BODY + limbs + face(mood, activity) + extras(mood, activity)
}

const PACE: Record<Mood, { lap: number; step: number }> = {
  chill: { lap: 48, step: 0.4 },
  ok: { lap: 30, step: 0.3 },
  worried: { lap: 15, step: 0.2 },
  panic: { lap: 8, step: 0.13 },
}

function sprite(mood: Mood, activity: Activity, title: string): string {
  const W = 800
  const SW = COLS * PX
  const { lap, step } = PACE[mood]
  const left = 20
  const right = W - SW - 20
  const isWalking = activity === 'wander'
  const startX = isWalking ? 0 : W / 2 - SW / 2
  const beat = step * 2

  const css = `
    .track{animation:${isWalking ? `walk ${lap}s linear infinite` : 'none'}}
    .flip{transform-origin:${SW / 2}px 0;animation:${isWalking ? `flip ${lap}s linear infinite` : 'none'}}
    .bob{animation:bob ${beat}s steps(1) infinite}
    .fA{animation:fa ${beat}s steps(1) infinite}
    .fB{animation:fb ${beat}s steps(1) infinite}
    .blink{animation:blink 4.2s steps(1) infinite}
    .sway{animation:sway 1.2s steps(1) infinite}
    .jump{animation:jump .5s steps(1) infinite}
    .shake{animation:shake .12s steps(1) infinite}
    .sweat{animation:sweat 1s steps(4) infinite}
    .s2{animation-delay:.5s}
    .dot{animation:dot 1.2s steps(1) infinite}
    .d2{animation-delay:.4s}.d3{animation-delay:.8s}
    .tw{animation:tw .6s steps(1) infinite}
    .t2{animation-delay:.2s}.t3{animation-delay:.4s}
    @keyframes walk{0%{transform:translateX(${left}px)}42%{transform:translateX(${right}px)}50%{transform:translateX(${right}px)}92%{transform:translateX(${left}px)}100%{transform:translateX(${left}px)}}
    @keyframes flip{0%,45.9%{transform:scaleX(1)}46%,95.9%{transform:scaleX(-1)}96%,100%{transform:scaleX(1)}}
    @keyframes bob{0%{transform:translateY(0)}50%{transform:translateY(-${PX}px)}}
    @keyframes fa{0%{opacity:1}50%{opacity:0}}
    @keyframes fb{0%{opacity:0}50%{opacity:1}}
    @keyframes blink{0%{opacity:1}94%{opacity:0}98%{opacity:1}}
    @keyframes sway{0%{transform:translateX(0)}50%{transform:translateX(${PX * 2}px)}}
    @keyframes jump{0%{transform:translateY(0)}50%{transform:translateY(-${PX * 6}px)}}
    @keyframes shake{0%{transform:translateX(-${PX}px)}50%{transform:translateX(${PX}px)}}
    @keyframes sweat{0%{transform:translateY(0);opacity:1}100%{transform:translateY(${PX * 8}px);opacity:0}}
    @keyframes dot{0%{opacity:.25}33%{opacity:1}66%{opacity:.25}}
    @keyframes tw{0%{opacity:1}50%{opacity:.15}}
  `
    .replace(/\s+/g, ' ')
    .trim()

  const body =
    activity === 'thinking' ? 'sway' : activity === 'happy' ? 'jump' : mood === 'panic' ? 'bob shake' : 'bob'

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -30 ${W} 130" width="100%" height="130" preserveAspectRatio="xMidYMax meet" shape-rendering="crispEdges">` +
    `<title>${title}</title><style>${css}</style>` +
    `<g class="track"><g transform="translate(${startX} 2)"><g class="flip">` +
    `<rect x="${10 * PX}" y="${ROWS * PX}" width="${28 * PX}" height="${PX}" fill="#2A2120" opacity="0.12"/>` +
    `<g class="${body}">${girl(mood, activity)}</g>` +
    `</g></g></g></svg>`
  )
}

const FACES: Record<Mood | Activity, string> = {
  chill: '(｡•ᴗ•｡)♪',
  ok: '(・ω・)',
  worried: '(；・_・)💦',
  panic: '(((;°Д°)))',
  wander: '(・ω・)',
  thinking: '(・・?)…',
  happy: 'ヽ(＾▽＾)ノ✨',
}

// ---------- hooks ----------

export const register: Register = on => {
  let happyTimer = 0

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'dance',
      description: 'Show or hide Claude-chan',
    })
    try {
      const u = await $.session.usage()
      await update($, usage, () => tightest(u.rateLimits))
    } catch {
      // no reading yet; she stays relaxed
    }

    return next(e)
  })

  on('command.run', { command: 'dance' }, async $ => {
    const hidden = await update($, isHidden, v => !v)

    return { text: hidden ? 'Claude-chan is taking a nap. /dance to wake her.' : 'Claude-chan is back! ♪' }
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('rateLimits')) {
      await update($, usage, () => tightest(e.rateLimits))
    }

    return next(e)
  })

  on('prompt.submit', async ($, e, next) => {
    happyTimer += 1
    await update($, isHappy, () => false).catch(() => false)

    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    const mine = ++happyTimer
    await update($, isHappy, () => true)
    void $.clock.sleep(HAPPY_MS).then(async () => {
      if (mine === happyTimer) await update($, isHappy, () => false)
    })

    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || (await read($, isHidden))) return next(e)

    const u = await read($, usage)
    const mood = moodFor(u)
    const activity: Activity = e.props.isWorking ? 'thinking' : (await read($, isHappy)) ? 'happy' : 'wander'
    const left = u === null ? null : Math.max(0, Math.round(100 - u.percentUsed))
    const title =
      left === null
        ? 'Claude-chan'
        : `Claude-chan · ${left}% of your ${windowName(u!.kind)} limit left`

    let note = ''
    if (u !== null && (mood === 'worried' || mood === 'panic')) {
      const now = await $.clock.now()
      note =
        (mood === 'panic' ? 'Eek! ' : 'Um… ') +
        `only ${left}% of your ${windowName(u.kind)} limit left.` +
        resetsIn(u.resetsAt, now)
    }

    const els = $.ui.resolve(e)
    const { Box, Text } = els

    if (!('Svg' in els)) {
      const face = activity === 'wander' ? FACES[mood] : FACES[activity]

      return (
        <Box>
          <Text color="#D97757">{face}</Text>
          {note !== '' && <Text dimColor> {note}</Text>}
        </Box>
      )
    }

    const { Svg } = els

    return (
      <Box flexDirection="column">
        <Svg source={sprite(mood, activity, title)} alt={title} height={130} isInteractive />
        {note !== '' && <Text dimColor>{note}</Text>}
      </Box>
    )
  })
}
