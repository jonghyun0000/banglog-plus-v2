import { displayLength, lengthUnit } from './units'
import { useId, type ReactNode } from 'react'
import type { Kind } from './guide'
import { useLocale, type Lang } from './locale'
import { guideFor } from './guideLocale'
import { diagrams } from './diagramLocale'

type Copy = typeof diagrams.ko
function measure(n: number, lang: Lang) {
  return new Intl.NumberFormat(lang, { maximumFractionDigits: 2 }).format(n)
}

type DrawingProps = {
  imperial?: boolean
  lang?: Lang
  kind: Kind
  answer: number
  width: number
  height: number
  depth: number
  damageCm: number
  scope: 'patch' | 'wall' | 'room'
  color: string
}

const ink = '#17243c',
  blue = '#2463eb',
  line = '#7087a9',
  quiet = '#b8c9df'
const pale = '#dceaff',
  paper = '#fff',
  bg = '#f3f7fd',
  alert = '#b64232'
const clamp = (x: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, x))

// The 500-unit viewBox is shared by every translation. Keep long Latin
// labels on two lines in the right-hand gutter, never across the leader.
function label(
  x: number,
  y: number,
  value: string,
  fill = ink,
  size = 16,
  anchor: 'start' | 'middle' | 'end' = 'middle',
  maxWidth = 450,
) {
  const gutter = anchor === 'start' && x >= 345 && x < 400
  const room = Math.min(maxWidth, anchor === 'start' ? 490 - x : 450)
  const units = (v: string) =>
    Array.from(v).reduce(
      (sum, c) =>
        sum +
        (/^[一-鿿가-힣ぁ-ヿ！-～。、「」]$/u.test(c)
          ? 1.04
          : /[ilI.,…' ·]/.test(c)
            ? 0.33
            : /[MWmw@%]/.test(c)
              ? 0.93
              : 0.62),
      0,
    ) * size
  const parts = [value]
  if (gutter && units(value) > room && value.includes(' ')) {
    const tokens = value.split(' ')
    let split = 1
    for (let i = 2; i < tokens.length; i++) {
      if (
        Math.abs(units(tokens.slice(0, i).join(' ')) - units(value) / 2) <
        Math.abs(units(tokens.slice(0, split).join(' ')) - units(value) / 2)
      )
        split = i
    }
    parts.splice(0, 1, tokens.slice(0, split).join(' '), tokens.slice(split).join(' '))
  }
  return (
    <text stroke="none" fill={fill} fontWeight={660} textAnchor={anchor} letterSpacing="-.35">
      {parts.map((part, i) => {
        const width = units(part)
        const lineY = y + (i - (y === 100 ? parts.length - 1 : 0)) * (size + 3)
        return (
          <tspan
            key={i}
            x={x}
            y={lineY}
            fontSize={size}
            textLength={width > room ? room : undefined}
            lengthAdjust="spacingAndGlyphs"
          >
            {part}
          </tspan>
        )
      })}
    </text>
  )
}

function pin(x: number, y: number, color = blue) {
  return (
    <g stroke="none" fill={color}>
      <circle cx={x} cy={y} r="12" opacity=".14" />
      <circle cx={x} cy={y} r="6" stroke={paper} strokeWidth="2.5" />
    </g>
  )
}

function Water({ x, y, r = 1 }: { x: number; y: number; r?: number }) {
  return (
    <path
      transform={`translate(${x} ${y}) scale(${r})`}
      d="M0 -9Q-7 0 -7 3a7 7 0 0 0 14 0Q7 0 0 -9Z"
      stroke={blue}
      fill="#a7d1fd"
      strokeWidth="1.5"
    />
  )
}

function pipe(d: string, active: boolean, tint = blue) {
  return (
    <g fill="none">
      <path d={d} stroke={active ? tint : line} strokeWidth="14" />
      <path d={d} stroke={active ? pale : paper} strokeWidth="10" />
      <path d={d} stroke={active ? tint : quiet} strokeWidth="1.6" strokeDasharray="5 6" />
    </g>
  )
}

function caption(value: string, warning = false) {
  return (
    <g>
      <path d="M36 219H464" stroke="#d6e2f2" strokeWidth="1" />
      {label(250, 244, value, warning ? alert : blue, 17)}
    </g>
  )
}

function Room({
  imperial = false,
  lang = 'ko',
  width,
  height,
  depth,
  damageCm,
  scope,
  color,
  answer,
  grain,
}: DrawingProps & { grain: string }) {
  // Perspective sketch. The visible patch has a minimum size for readability.
  const w = clamp(140 + (width - 2) * 32, 135, 265)
  const h = clamp(94 + (height - 2.4) * 32, 78, 114)
  const side = clamp(42 + (depth - 2) * 12, 36, 71)
  const tilt = side * 0.43
  const l = 250 - w / 2,
    r = 250 + w / 2
  const top = 110 - h / 2,
    bottom = 110 + h / 2
  const a = l - side,
    b = r + side,
    foot = bottom + tilt
  const patchW = clamp(
    19 + Math.sqrt(Math.max(damageCm, 0) / (Math.max(width, 0.1) * 100)) * w * 0.55,
    25,
    w * 0.62,
  )
  const patchH = Math.min(32, patchW * 0.62)
  const py = bottom - h * 0.32
  const swatch = /^#[a-f\d]{3,8}$/i.test(color) ? color : '#ece7da'
  const full = scope === 'room',
    patch = scope === 'patch'
  const sides = `M${a} ${top - tilt}L${l} ${top}V${bottom}L${a} ${foot}Z M${b} ${top - tilt}L${r} ${top}V${bottom}L${b} ${foot}Z`
  const copy = diagrams[lang]
  const [wide, deep, high, damage] = copy.dims
  return (
    <>
      <path d={`M${l} ${bottom}H${r}L${b} ${foot}H${a}Z`} fill="#e1eaf4" stroke={line} />
      {Array.from({ length: 7 }, (_, k) => {
        const t = (k + 1) / 8
        return (
          <path
            key={k}
            d={`M${l + t * w} ${bottom}L${a + t * (b - a)} ${foot}`}
            stroke="#c0d0e3"
            strokeWidth="1"
          />
        )
      })}
      <path d={sides} fill={full ? swatch : '#eaf0f8'} stroke={full ? blue : line} />
      {full && <path d={sides} fill={grain} stroke={blue} />}
      <rect x={l} y={top} width={w} height={h} fill={patch ? paper : swatch} stroke={patch ? line : blue} />
      {!patch && <rect x={l} y={top} width={w} height={h} fill={grain} stroke={blue} />}
      <path
        d={`M${a} ${foot - 5}L${l} ${bottom - 5}H${r}L${b} ${foot - 5}`}
        stroke={full ? blue : line}
        strokeWidth="1"
      />
      {patch && (
        <rect
          x={250 - patchW / 2}
          y={py - patchH / 2}
          width={patchW}
          height={patchH}
          rx="2"
          fill={swatch}
          stroke={blue}
          strokeWidth="2"
          strokeDasharray="4 3"
        />
      )}
      <path
        d={`M${250 - patchW * 0.31} ${py - 4}l${patchW * 0.2} 7 5 -6 4 4 ${patchW * 0.21} -4`}
        stroke={blue}
        strokeWidth="2.2"
      />
      <path d={`M250 ${top + 31}V${py - patchH / 2 - 2}`} stroke={blue} strokeWidth="1.2" />
      <rect
        x="193"
        y={top + 6}
        width="114"
        height="26"
        rx="13"
        fill={paper}
        stroke="#cfddf5"
        strokeWidth="1"
      />
      {label(
        250,
        top + 24,
        damage +
          ' ' +
          measure(displayLength(damageCm, 'cm', imperial), lang) +
          ' ' +
          lengthUnit('cm', imperial),
        blue,
        15,
        'middle',
        104,
      )}
      <g stroke={line} strokeWidth="1.1">
        <path d={`M${l} ${top - 6}v-16m0 6H${r}m0 10v-16`} />
        <path d={`M${a - 6} ${top - tilt}h-13m6 0V${foot}m7 0h-13`} />
        <path d={`M${r + 1} ${bottom + 11}l${side} ${tilt}m-3 5 6 -10M${r - 2} ${bottom + 16}l6 -10`} />
      </g>
      {label(
        250,
        top - 23,
        wide + ' ' + measure(displayLength(width, 'm', imperial), lang) + ' ' + lengthUnit('m', imperial),
        ink,
        15,
        'middle',
        132,
      )}
      <g transform={`translate(${a - 20} 110) rotate(-90)`}>
        {label(
          0,
          0,
          high + ' ' + measure(displayLength(height, 'm', imperial), lang) + ' ' + lengthUnit('m', imperial),
          ink,
          15,
          'middle',
          116,
        )}
      </g>
      {label(
        r + side / 2 - 17,
        Math.min(212, bottom + tilt / 2 + 40),
        deep + ' ' + measure(displayLength(depth, 'm', imperial), lang) + ' ' + lengthUnit('m', imperial),
        ink,
        15,
        'middle',
        111,
      )}
      {caption(answer === 0 ? copy.scope[scope] + ' · ' + copy.wallNote[0] : copy.wallNote[answer])}
    </>
  )
}

function Leak({ answer, grain, copy }: { answer: number; grain: string; copy: Copy }) {
  const wet = answer > 0,
    urgent = answer === 2
  return (
    <>
      <path d="M63 30V204M399 30V204M63 204H399" stroke={line} strokeWidth="3" />
      <rect x="63" y="94" width="336" height="25" fill={paper} stroke={line} />
      <rect x="63" y="94" width="336" height="25" fill={grain} stroke="none" />
      <path d="M86 41H166L157 62H95ZM120 41V29h16v4" fill={paper} stroke={line} />
      {pipe('M126 62V78H365', false)}
      {pipe('M365 28V201', false)}
      <path d="M121 91H330M377 70H402" stroke={quiet} strokeDasharray="2 4" />
      {label(238, 48, copy.pipes[0], ink, 16, 'middle', 132)}
      {label(411, 76, copy.pipes[1], ink, 16, 'start')}
      {label(79, 176, copy.pipes[2], ink, 16, 'start', 86)}
      <path
        d="M144 119c11 11 25 3 38 10s19 -2 32 1 19 -4 26 -11Z"
        fill={wet ? '#afcef6' : '#e2d8c5'}
        stroke={wet ? blue : '#9e8665'}
        strokeDasharray={wet ? undefined : '4 3'}
      />
      {wet && (
        <>
          <Water x={171} y={149} r={0.72} />
          <Water x={189} y={157} r={0.95} />
        </>
      )}
      {urgent && (
        <g stroke={alert}>
          <path d="M292 119V136M280 141L286 132H298L304 141Z" fill="#f8dfd6" />
          <circle cx="292" cy="137" r="19" strokeDasharray="4 3" />
        </g>
      )}
      <path d="M226 127L247 151V165" stroke={urgent ? alert : blue} strokeWidth="1.4" />
      {pin(226, 127, urgent ? alert : blue)}
      {label(253, 186, copy.leak[answer], urgent ? alert : blue, 16, 'middle', 166)}
      {caption(copy.leakNote[urgent ? 1 : 0], urgent)}
    </>
  )
}

function Drain({ answer, copy }: { answer: number; copy: Copy }) {
  const multiple = answer > 0,
    overflow = answer === 2
  const tint = overflow ? alert : blue
  return (
    <>
      {label(103, 33, copy.sinks[0], ink, 16, 'middle', 137)}
      {label(262, 33, copy.sinks[1], ink, 16, 'middle', 137)}
      <path d="M34 82H346" stroke={quiet} strokeDasharray="2 5" />
      <path d="M49 75H157Q147 102 123 102H83Q59 102 49 75ZM201 75H323V101H201Z" fill={paper} stroke={line} />
      <path d="M66 74V59q0 -10 10 -10h14v7M223 74V58c0 -19 24 -19 24 0" stroke={line} strokeWidth="4" />
      <path d="M60 83h85m64 1h106" stroke={quiet} />
      {pipe('M150 169H390', multiple, tint)}
      {pipe('M103 105V128Q103 141 115 141T127 128V125H150V169', true, tint)}
      {pipe('M262 105V128Q262 141 274 141T286 128V125H309V169', multiple, tint)}
      {pipe('M390 43V198', multiple, tint)}
      {label(406, 74, copy.pipes[1], multiple ? tint : ink, 16, 'start')}
      {pin(103, 94, tint)}
      {multiple && pin(262, 94, tint)}
      {multiple && pin(390, 169, tint)}
      {!multiple && (
        <path d="M36 65V47H49M157 47H170V65M36 93V111H49M157 111H170V93" stroke={blue} strokeWidth="2.3" />
      )}
      {overflow &&
        [103, 262].map((x) => (
          <path key={x} d={`M${x + 11} 88V49m-8 8 8 -8 8 8`} stroke={alert} strokeWidth="2.8" />
        ))}
      {label(239, 201, copy.drains[answer], tint, 16, 'middle', 282)}
      {caption(copy.drainNote[answer], overflow)}
    </>
  )
}

function callout(x: number, y: number, title: string, note: string, warning = false) {
  const tone = warning ? alert : blue
  return (
    <>
      <path d={`M${x} ${y}L321 108H346`} stroke={tone} strokeWidth="1.5" />
      {pin(x, y, tone)}
      {label(351, 100, title, tone, 17, 'start')}
      {label(351, 126, note, ink, 15, 'start')}
    </>
  )
}

function spots(x: number, y: number) {
  return (
    <g transform={`translate(${x} ${y})`} fill="#556a80" stroke="none">
      {[
        [0, 0, 5],
        [9, -7, 2],
        [15, 3, 4],
        [0, -14, 3],
        [26, -3, 3],
        [22, 12, 2],
        [12, 15, 3],
        [29, 7, 2],
        [-6, -6, 1],
      ].map(([cx, cy, r], i) => (
        <circle key={i} cx={cx} cy={cy} r={r} />
      ))}
    </g>
  )
}

function Surface({
  kind,
  answer,
  copy,
}: {
  kind: 'tile' | 'floor' | 'silicone' | 'moisture' | 'window'
  answer: number
  copy: Copy
}) {
  const [title, note, summary] = copy[kind][answer]
  if (kind === 'tile')
    return (
      <>
        {Array.from({ length: 12 }, (_, i) => {
          const x = 37 + (i % 4) * 65,
            y = 29 + Math.floor(i / 4) * 54
          const active = i === 6 || (answer === 1 && [1, 5, 10].includes(i))
          const loose = i === 6 && answer === 2
          return (
            <g key={i} transform={`translate(${x},${y})`}>
              {loose && <rect width="61" height="50" fill={quiet} stroke="none" />}
              <rect
                width="61"
                height="50"
                rx="2"
                fill={active ? pale : paper}
                stroke={loose ? alert : active ? blue : quiet}
                transform={loose ? 'translate(4,7) rotate(8 30 25)' : undefined}
              />
            </g>
          )
        })}
        {answer !== 2 && (
          <path
            d={
              answer === 0
                ? 'M175 84L183 99L179 105L198 118L205 132M180 106L169 111'
                : 'M126 30L113 48L137 65L128 76L147 99L144 112L174 105L182 119L206 127L195 151L213 163L205 187M147 99L134 92'
            }
            stroke={blue}
            strokeWidth="2.5"
          />
        )}
        {callout(204, answer === 2 ? 130 : 124, title, note, answer === 2)}
        {caption(summary, answer === 2)}
      </>
    )
  if (kind === 'floor')
    return (
      <>
        <path d="M32 159H289V178H32Z" fill="#d2ddeb" stroke={line} />
        <path d="M32 159L83 43H305L289 159Z" fill="#fffaf2" stroke={line} />
        <g stroke="#b4a699" strokeWidth="1.15">
          <path d="M73 159L119 43M117 159L155 43M160 159L192 43M203 159L230 43M246 159L267 43M65 84H103M99 93H139M124 135H166M184 73H223M214 114H254M259 81H300" />
          <path d="M59 130L72 98M111 119L117 103M174 64L161 97M266 138L271 101M239 89L244 66" opacity=".46" />
        </g>
        {answer === 0 ? (
          <path d="M144 81L170 95L163 98L206 118M171 110L193 123" stroke={blue} strokeWidth="2.7" />
        ) : answer === 1 ? (
          <path d="M164 94L184 88L202 103L185 117L161 108Z" fill="#b1c6e5" stroke={blue} strokeWidth="2.3" />
        ) : (
          <g>
            <path d="M117 159Q138 120 160 159L192 43Q175 25 155 43Z" fill={pale} stroke={blue} />
            <path d="M117 159Q138 120 160 159Z" fill="#94acc9" stroke={line} />
            <Water x={194} y={139} />
            <Water x={211} y={128} r={0.7} />
          </g>
        )}
        {callout(answer === 2 ? 152 : 190, 105, title, note, false)}
        {caption(summary, false)}
      </>
    )
  if (kind === 'silicone')
    return (
      <>
        <rect x="52" y="28" width="243" height="101" fill={paper} stroke={line} />
        <path d="M52 78H295M112 28V129M173 28V129M235 28V129" stroke={quiet} />
        <path
          d="M52 129H295L263 175H23ZM23 175V191H263V175M263 191L295 145V129"
          fill="#e3ebf5"
          stroke={line}
        />
        <path d="M43 142H284M36 152H278" stroke="#c1cede" />
        <path d="M52 129H295" stroke="#a6bfdc" strokeWidth="9" />
        <path d="M119 129H147L155 124L165 135L171 127L193 129H219" stroke={blue} strokeWidth="3" />
        {answer === 1 && (
          <>
            <Water x={159} y={151} />
            <Water x={183} y={163} r={0.75} />
          </>
        )}
        {answer === 2 && (
          <>
            {spots(125, 116)}
            {spots(199, 125)}
          </>
        )}
        {callout(214, 129, title, note, false)}
        {caption(summary, false)}
      </>
    )
  const moisture = kind === 'moisture'
  const urgent = !moisture && answer === 2
  return (
    <>
      <path d="M38 198V24H302V198ZM38 190H302" stroke={quiet} fill={paper} />
      <rect x="67" y="46" width="200" height="118" fill="#e4f2ff" stroke={line} strokeWidth="3" />
      <path d="M75 54H157V156H75ZM175 54H259V156H175Z" stroke={line} />
      <path d="M90 96L119 67M89 110L101 98M210 96L239 67M209 110L221 98" stroke={paper} strokeWidth="4" />
      <rect x="160" y="94" width="12" height="24" rx="4" stroke={line} fill={paper} />
      <rect x="56" y="164" width="222" height="8" rx="2" fill="#d6e0ed" stroke={line} />
      {moisture &&
        answer === 0 &&
        [
          [102, 126],
          [137, 139],
          [205, 137],
          [228, 113],
        ].map(([x, y]) => <Water key={x} x={x} y={y} r={0.75} />)}
      {moisture && answer === 1 && (
        <path
          d="M209 25Q209 43 229 39T258 54T278 81Q280 95 301 86V25Z"
          fill="#b6d6f9"
          stroke={blue}
          strokeDasharray="4 4"
        />
      )}
      {moisture && answer === 2 && (
        <>
          {spots(236, 147)}
          {spots(266, 162)}
        </>
      )}
      {!moisture && answer === 0 && <path d="M257 56L246 156H259Z" fill={pale} stroke={blue} />}
      {urgent && <path d="M268 69L277 79L270 89L280 99M269 118L279 129" stroke={alert} strokeWidth="2.5" />}
      {moisture
        ? callout([227, 277, 257][answer], [115, 53, 153][answer], title, note)
        : callout([252, 166, 272][answer], [134, 104, 83][answer], title, note, urgent)}
      {caption(summary, urgent)}
    </>
  )
}

function Plan({
  kind,
  answer,
  copy,
}: {
  kind: 'heating' | 'electric' | 'fixture' | 'pest' | 'unknown'
  answer: number
  copy: Copy
}) {
  const urgent = answer === 2 && kind !== 'pest'
  const tint = urgent ? alert : blue
  const [title, note, summary] = copy[kind][answer]
  const rooms = [
    [95, 65],
    [226, 65],
    [109, 151],
    [230, 151],
    [294, 151],
  ]
  const points =
    kind === 'heating'
      ? [[0, 1], [0, 1, 2], [1]][answer]
      : kind === 'fixture'
        ? [[1], [2], [2]][answer]
        : kind === 'pest' && answer === 2
          ? [1, 4]
          : answer === 1
            ? [1, 2, 3]
            : [2]
  const [x, y] = rooms[points[points.length - 1]]
  return (
    <>
      <path d="M34 29H273V194H34Z" fill={paper} stroke={line} strokeWidth="3" />
      <path d="M280 29H309V194H280" fill="#e4edf9" stroke={quiet} />
      <path
        d="M34 102H96M122 102H190M167 29V102M191 102V150M191 177V194M273 126V159"
        stroke={line}
        strokeWidth="3"
      />
      <g fill="#e7eef7" stroke="#96aac6" strokeWidth="1.4">
        <rect x="43" y="38" width="31" height="55" rx="9" />
        <path d="M174 37H264V94H246V55H174Z" />
        <rect x="195" y="39" width="26" height="14" rx="4" fill={paper} />
        <path d="M45 128H61V167H126V183H45Z" />
        <rect x="201" y="127" width="62" height="56" rx="3" />
        <path d="M202 141H263M232 127V141M43 109H105V119H43Z" />
        <circle cx="258" cy="76" r="5" />
      </g>
      {kind === 'heating' && answer === 1 && (
        <path
          d="M78 127H161Q171 127 171 135T161 143H78Q70 143 70 151T78 159H164"
          stroke={blue}
          strokeWidth="1.5"
          strokeDasharray="4 3"
        />
      )}
      {points.map((i) => {
        const [cx, cy] = rooms[i]
        return (
          <g key={i} transform={`translate(${cx} ${cy})`}>
            <circle
              r="20"
              stroke={tint}
              strokeWidth="1.5"
              strokeDasharray="4 4"
              fill={urgent ? '#fff1ee' : pale}
            />
            {kind === 'electric' && !urgent ? (
              <path d="M-6 -6L6 6M-6 6L6 -6M-10 0A10 10 0 1 0 10 0A10 10 0 1 0 -10 0" stroke={blue} />
            ) : urgent ? (
              <path d="M0 -11L11 9H-11ZM0 -4V2M0 5v.5" stroke={alert} strokeWidth="2" />
            ) : kind === 'heating' && i < 2 ? (
              <Water x={0} y={0} r={0.8} />
            ) : (
              pin(0, 0, tint)
            )}
          </g>
        )
      })}
      <path d={`M${x + 19} ${y}H319L336 109H346`} stroke={tint} strokeWidth="1.4" />
      {label(350, 100, title, tint, 17, 'start')}
      {label(350, 126, note, ink, 15, 'start')}
      {label(170, 212, copy.location, line, 14, 'middle', 255)}
      {caption(summary, urgent)}
    </>
  )
}

export function Schematic(props: DrawingProps) {
  const uid = 'finish-' + useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const grain = 'url(#' + uid + ')'
  const { lang: defaultLanguage } = useLocale()
  const { kind, answer, lang = defaultLanguage } = props
  const copy = diagrams[lang]
  if (![0, 1, 2].includes(answer)) return null
  let drawing: ReactNode
  switch (kind) {
    case 'wallpaper':
      drawing = <Room {...props} lang={lang} grain={grain} />
      break
    case 'leak':
      drawing = <Leak copy={copy} answer={answer} grain={grain} />
      break
    case 'drain':
      drawing = <Drain copy={copy} answer={answer} />
      break
    case 'floor':
    case 'tile':
    case 'silicone':
    case 'moisture':
    case 'window':
      drawing = <Surface copy={copy} kind={kind} answer={answer} />
      break
    case 'heating':
    case 'electric':
    case 'fixture':
    case 'pest':
    case 'unknown':
      drawing = <Plan copy={copy} kind={kind} answer={answer} />
      break
    default:
      return null
  }
  const guide = guideFor(kind, lang)
  const dimensions = [props.width, props.depth, props.height, props.damageCm]
    .map(
      (n, i) =>
        copy.dims[i] +
        ' ' +
        measure(displayLength(n, i === 3 ? 'cm' : 'm', !!props.imperial), lang) +
        ' ' +
        lengthUnit(i === 3 ? 'cm' : 'm', !!props.imperial),
    )
    .join(', ')
  const description =
    kind === 'wallpaper'
      ? dimensions + '. ' + (answer === 0 ? copy.scope[props.scope] : copy.wallNote[answer])
      : guide.options[answer] + '. ' + guide.first[answer]
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="100%"
      viewBox="0 0 500 260"
      role="img"
      lang={lang === 'zh' ? 'zh-Hans' : lang}
      aria-label={guide.name + ' · ' + copy.example + '. ' + description}
      style={{
        display: 'block',
        width: '100%',
        height: 'auto',
        fontFamily: 'Pretendard, Apple SD Gothic Neo, sans-serif',
      }}
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.8"
    >
      <defs>
        <pattern id={uid} width="9" height="9" patternUnits="userSpaceOnUse">
          <path d="M0 9L9 0" stroke={blue} strokeWidth=".8" opacity=".24" />
        </pattern>
      </defs>
      <rect width="500" height="260" fill={bg} />
      {drawing}
    </svg>
  )
}
