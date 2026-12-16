import type { Diagnosis, Emergency } from './diagnosis'

function normalize(note: string) {
  return (
    note
      .slice(0, 1000)
      .normalize('NFKC')
      .toLowerCase()
      .replace(/[\u200b-\u200f\ufeff]/g, '')
      // Vietnamese chảy (flow), chạy (run) and cháy (burn) collapse into one token after accent folding.
      .replace(/chảy/g, 'flow')
      .replace(/chạy/g, 'run')
      .replace(/cháy/g, 'firevn')
      .replace(/\p{Script=Latin}/gu, (c) => c.normalize('NFD').replace(/\p{M}/gu, '').replace('đ', 'd'))
      .replace(/[ \t]+/g, ' ')
  )
}

// Negation is scoped to the individual sign, so "no smoke, but sparks" stays urgent.
function affirmed(note: string) {
  return (
    normalize(note)
      .replace(
        /가스(?:가|는|도)?\s*(?:새지\s*않|안\s*새|누출되지\s*않|경보(?:기)?(?:가|에서)?\s*울리지\s*않)/g,
        ' ',
      )
      .replace(/(?:천장|벽)(?:이|은|도)?\s*(?:처지지|무너지지)\s*않/g, ' ')
      .replace(/물(?:이|은|도)?\s*(?:들어가지|쏟아지지|흘러들지|묻지)\s*않/g, ' ')
      .replace(/(?:水が入っていない|水が入っていません|水が漏れていない|水が漏れていません)/g, ' ')
      .replace(/\b(?:is not|isn't|isn’t|not) (?:sagging|collapsing|flooded|flooding)\b/g, ' ')
      .replace(/\bno (?:sign of |signs of )?(?:flooding|sagging|natural gas(?: leak| smell)?)\b/g, ' ')
      // “Light brown” describes a colour, not an electrical fitting.
      .replace(
        /\blight[ -](?=brown|blue|green|gr[ae]y|beige|pink|yellow|orange|purple|red|tan|colou?red)\b/g,
        ' ',
      )
      .replace(/\b(?:gas is not leaking|gas isn['’]t leaking)\b/g, ' ')
      .replace(/\bnatural gas\b/g, 'gas')
      .replace(/(?:보일러|세탁기|가전)?\s*화재보험/g, ' ')
      .replace(/\b(?:fire|smoke) (?:insurance|damage claim|inspection)\b/g, ' ')
      // Suppress a clearly negated list, not any fresh assertion after it.
      // A closed pair such as "no leaking or burning smell" shares the first negation.
      // Stop before a contrasting clause. Keep ambiguous continuations for human review.
      .replace(
        /\b(?:no|without|neither) (?:leaks?|leaking|smoke|burning smell) (?:or|nor) (?:leaks?|leaking|smoke|burning smell)(?=[ \t]*(?:[.!?;]|$|,?\s+(?:but|yet|however)\b))/g,
        ' ',
      )
      .replace(
        /\b(?:no|without|neither) (?:smoke|gas smell|sparks?|fire|flames?|water|moisture)(?:\s*(?:,|or|nor|and)\s*(?:smoke|gas smell|sparks?|fire|flames?|water|moisture))+\b/g,
        ' ',
      )
      .replace(
        /\b(?:no hay|sin) (?:humo|chispas?|fuego|olor a gas|agua)(?:\s*(?:,|ni|o)\s*(?:humo|chispas?|fuego|olor a gas|agua))+\b/g,
        ' ',
      )
      .replace(
        /\bkhong (?:co|thay) (?:khoi|tia lua|mui gas|nuoc)(?:\s*(?:,|va|hoac|hay)\s*(?:khoi|tia lua|mui gas|nuoc))+\b/g,
        ' ',
      )
      .replace(
        /\b(?:smoke|carbon monoxide) (?:detector|alarm)(?: batteries| battery)? (?:is |are )?(?:low|broken|missing|expired|not working|needs? replacing)\b/g,
        ' ',
      )
      .replace(/\bno electrical (?:faults?|problems?|devices?|equipment)\b/g, ' ')
      .replace(
        /(?:가스(?:가|에서)?\s*(?:냄새|누출)|일산화탄소|타는\s*냄새|탄\s*냄새|누전|불꽃|스파크|화재|연기|감전|누수|침수|물기|습기|곰팡이)(?:도|는|은|이|가)?\s*(?:전혀\s*)?(?:없|안\s*나|아니|나지\s*않|발생하지\s*않)/g,
        ' ',
      )
      .replace(/(?:물이?\s*새|젖|축축하|떨어지)지\s*않/g, ' ')
      .replace(
        /\b(?:no|without|not|never|don['’]t|do not|does not|doesn['’]t|isn['’]t|is not|can['’]t|cannot)\s+(?:(?:any|a|an|the|visible|signs? of|see|smell|smelling|detect|feel)\s+){0,4}(?:gas(?: smell| leak)?|smoke|fire|sparks?|sparking|burning smell|electrical? shock|leaks?|leaking|wet|water|damp(?:ness)?|moisture|mold|mould|flooding|trapped)\b/g,
        ' ',
      )
      .replace(
        /(?:ガス(?:の)?(?:におい|臭い|匂い|漏れ)|ガス臭|煙|火花|水漏れ|湿気|漏電|感電|焦げ臭|濡れ)(?:は|も|が|て)?(?:全く)?(?:ありませ|ない|いませ|いない|しな|しませ|出ていな|なし)\S*?(?=[。、,\s]|けど|が|$)/g,
        ' ',
      )
      .replace(
        /(?:没(?:有)?|无|并无|不是|没有出现|闻不到|沒有|無|未发现|未見|不)(?:任何|出现|闻到|明显的?)?(?:烟雾?|煙霧?|煤气味?|燃气味?|瓦斯味?|火花|漏电|触电|漏水|渗水|潮湿|湿气|积水|着火|发霉)/g,
        ' ',
      )
      .replace(
        /\b(?:no (?:hay|huelo|veo|tengo|huele a|sale|esta)|sin|ningun[oa]?) (?:ningun[oa]? )?(?:olor a gas|gas|humo|fuego|chispas?|olor a quemado|humedad|fugas?(?: de agua)?|mojad[oa]|agua|filtraciones?)\b/g,
        ' ',
      )
      .replace(
        /\b(?:khong|chang)(?: he)?(?: co| thay| ngui thay| bi)? (?:mui (?:khi )?gas|khoi|tia lua(?: dien)?|chay|firevn|mui khet|ro ri(?: nuoc)?|tham nuoc|uot|am moc|dien giat|ngap nuoc)\b/g,
        ' ',
      )
  )
}

const smoke =
  /가스(?:가|에서)?\s*(냄새|누출|새|샌|샙|샜|누설)|가스\s*경보(?:기)?(?:가|에서)?\s*울(?:려|리|렸|립)|일산화탄소|타는\s*냄새|탄\s*냄새|화재|연기(?:가|를| 발생|$)|불이\s*났|\b(?:smok(?:e|ing)|fire (?:in|at|started|spreading)|gas (?:smell|leak(?:ing|s|ed)?|is leaking)|smell(?:s|ing)? (?:of |like )?gas|carbon monoxide|burning (?:smell|odor)|smell(?:s)? (?:of |like )?burning|on fire|flames?)\b|ガス(?:の|が)?(?:におい|臭|匂|漏れ)|焦げ臭|煙|火事|一酸化炭素|煤气味|燃气味|瓦斯味|天然气味|煤氣味|燃氣味|燃气泄漏|冒烟|有烟|有煙|冒煙|着火|烧焦味|一氧化碳|olor a gas|huele a gas|huelo gas|humo|incendio|olor a quemado|fuga de gas|monoxido de carbono|mui (?:khi )?gas|ro ri (?:khi )?gas|mui khet|co khoi|boc khoi|firevn|dang chay (?:lua|lon)|chay nha/
const arcing =
  /스파크|감전|누전|불꽃|\b(?:sparks?|sparking|electrical? shock|electric shock|electrocuted|exposed live wires?)\b|漏電|感電|火花|漏电|触电|電火花|chispas?|descarga electrica|electrocut|tia lua(?: dien)?|dien giat|ro dien/
const electrical =
  /콘센트|전선|전등|배선|스위치|조명|분전반|전기|멀티탭|플러그|형광등|전구|정전|\b(?:socket|outlet|plug|switch|light(?:s|ing)?|lightbulb|wires?|wiring|breaker|electric(?:al|ity)?|power outage|blackout)\b|コンセント|スイッチ|電線|照明|停電|電気|插座|灯具|電燈|电灯|开关|电线|停电|天花灯|enchufe|toma(?:corriente| de corriente)|cable|luz|lampara|interruptor|electricidad|\bo cam\b|day dien|cong tac|bong den|mat dien/
const leak =
  /누수|물샘|물이?\s*(새|샙|흐르|떨어|샌|샜)|천장.*(?:얼룩|물|젖)|\b(?:leak(?:age|s|ing|ed)?|drip(?:s|ping)?|water stain|water damage|seepage)\b|水漏れ|漏水|雨漏り|水が(?:垂|落|漏れ|入っ|流れ)|水渍|渗水|滴水|滲水|水漬|gotera|gotea|fuga de agua|filtracion|pierde agua|ro ri(?: nuoc)?|nuoc (?:dang )?(?:nho|ri|chay|flow|ro)|tham nuoc|dot nuoc/
const moisture =
  /물기|물방울|물이?\s*(?:들어갔|들어가|흘러들|쏟아|뿜어|튀었|고였|고여|묻었|스며)|(?:콘센트|전선|전등|조명|스위치|분전반|전구)(?:에서|로|에)?\s*물이?\s*(?:나와|나오|나옵)|젖|축축|습기|곰팡|결로|반점|\b(?:wet|damp(?:ness)?|moisture|mo(?:u)?ld|condensation|water (?:is |was )?(?:on|near|in|inside|by|from|around|touching|at|over|coming|pouring|flowing|running|entering|leaking|seeping|spraying)|soaked)\b|濡れ|湿気|カビ|かび|結露|潮湿|积水|有水|进水|湿了|漏下|有水滴|发霉|霉斑|结露|長霉|潮濕|humedad|mojad[ao]|moho|condensacion|agua (?:en|sobre|cerca|sale|entra)|(?:sale|entra|cae) agua|am moc|nam moc|ngung tu|bi uot|co nuoc|ngam nuoc|dinh nuoc|nuoc vao/

export function analyzeTextSignals(note: string) {
  const text = affirmed(note)
  const damp = leak.test(text) || moisture.test(text)
  const electric = electrical.test(text) || arcing.test(text)
  let urgent: Emergency = 'none'
  if (smoke.test(text)) urgent = 'gas_smoke'
  else if (arcing.test(text) || (damp && electric)) urgent = 'electrical'
  else if (
    /천장.*(?:처져|처졌|처지[고는며면기]|처짐|처집|늘어져|내려앉|무너|떨어지려)|(?:ceiling|wall).{0,18}(?:collaps|sagging|falling)|天井.*(?:崩|落ちそう|たわん|垂れ下が)|天花板.*(?:塌|掉落|下垂)|techo.*(?:cae|derrumba|hundi|comba)|tran nha.*(?:sap|roi|vong|xe xuong)/.test(
      text,
    )
  )
    urgent = 'falling'
  else if (
    /침수|물이\s*차올|water (?:is )?rising|flooding rapidly|浸水|水位.*上升|水淹|inundando|nuoc dang dang/.test(
      text,
    )
  )
    urgent = 'flood'
  else if (
    /갇혔|갇혀|trapped inside|locked inside|cannot get out|can['’]t get out|閉じ込め|被困|encerrad[ao] dentro|atrapad[ao]|mac ket/.test(
      text,
    )
  )
    urgent = 'trapped'
  else if (/침입(?:자|했|중)|intruder|breaking in|侵入者|闯入|intruso|dot nhap/.test(text))
    urgent = 'intrusion'
  return { damp, electric, urgent }
}

// Wastewater calls for urgent building maintenance. Keep it separate from the
// flood/rescue route and from routine drain odours or slow drainage.
export function hasSewageBackflow(note: string): boolean {
  const text = normalize(note)
    .replace(
      /(?:오수|하수|하수구|변기|배수구)(?:가|는|에서)?\s*(?:역류|넘침|범람)(?:가|는|은|이)?\s*(?:없|아니|하지\s*않)/g,
      ' ',
    )
    .replace(/(?:넘치지|올라오지|역류하지)\s*않/g, ' ')
    .replace(/\b(?:no|without) (?:sewage|wastewater|sewer) (?:overflow|back[- ]?up|backflow)\b/g, ' ')
    .replace(
      /(?:汚水|排水)(?:の|が)?逆流(?:はありません|していません|しない)|(?:没有|无)污水(?:倒灌|溢出)/g,
      ' ',
    )
    .replace(/\b(?:no hay|sin) (?:desbordamiento|reflujo) de aguas residuales\b/g, ' ')
    .replace(/\bnuoc thai khong (?:trao|tran)/g, ' ')
  return (
    /(?:오수|하수구?|변기|배수구)(?:가|는|이|에서|로)?\s*(?:물이\s*)?(?:역류|넘쳐|넘치|넘친|넘침|올라오|올라와|차올라|솟아)/.test(
      text,
    ) ||
    /\b(?:raw sewage|sewage|wastewater|sewer|toilet) (?:is |keeps |has )?(?:back(?:ing|ed)?[ -]?up|backflow|overflow(?:s|ed|ing)?|coming (?:back )?up)\b/.test(
      text,
    ) ||
    /(?:汚水|排水|下水|トイレ)(?:が|の|から)?(?:逆流|あふれ|溢れ)|(?:污水|下水道|马桶)(?:正在|在)?(?:倒灌|回流|溢出|反涌)/.test(
      text,
    ) ||
    /\b(?:aguas residuales (?:suben|se desbordan|rebosan|salen)|(?:desbordamiento|reflujo) de aguas residuales|inodoro se desborda|nuoc thai (?:dang )?(?:trao|tran))\b/.test(
      text,
    )
  )
}

export function urgentText(note: string): boolean {
  return analyzeTextSignals(note).urgent !== 'none' || hasSewageBackflow(note)
}

const issueWords: [Diagnosis['kind'], RegExp][] = [
  [
    'drain',
    /배수|하수|오수|역류|막혔|막힘|변기|안\s*내려|drain|clog|backflow|blocked sink|toilet|sewage|排水|詰ま|トイレ|下水|堵塞|马桶|地漏|desague|atasc|inodoro|drenaje|bon cau|thoat nuoc|tac cong|nghet/,
  ],
  ['leak', leak],
  ['moisture', moisture],
  [
    'wallpaper',
    /벽지|도배|wallpaper|wall covering|壁紙|クロス|墙纸|墙布|牆紙|papel (?:de pared|pintado|tapiz)|giay dan tuong/,
  ],
  [
    'silicone',
    /실리콘|줄눈|sealant|\bsilicone\b|caulk|コーキング|シーリング|シリコン|密封胶|玻璃胶|硅胶|sellador|keo tram/,
  ],
  ['tile', /타일|\btiles?\b|タイル|瓷砖|地砖|azulejo|baldosa|gach/],
  ['floor', /바닥|장판|마루|floor|parquet|laminate|床|フローリング|地板|suelo|piso|san nha|san go/],
  [
    'heating',
    /보일러|난방|온수|boiler|heating|heater|hot water|radiator|給湯|暖房|お湯|锅炉|热水|暖气|calefaccion|caldera|agua caliente|nuoc nong|may suoi/,
  ],
  [
    'window',
    /창문|창틀|방충망|창호|window|flyscreen|fly screen|窓|網戸|窗|ventana|mosquitera|cua so|luoi chong muoi/,
  ],
  [
    'pest',
    /벌레|해충|바퀴벌레|모기|개미|\b(?:pests?|insects?|(?:cock)?roach(?:es)?|ants?|bed ?bugs?|mice|mouse|rats?|termites?)\b|害虫|ゴキブリ|蟑螂|虫子|蚂蚁|plaga|cucaracha|chinche|con trung|con gian|rep giuong/,
  ],
  [
    'fixture',
    /도어[락록]|현관문|가전|가구|냉장고|세탁기|에어컨|수납장|appliance|fridge|refrigerator|washing machine|washer|furniture|cabinet|air condition(?:er|ing)|\b(?:a\/?c|doors?|doorway|doorknob|doorbell|locks?|locked|locksmith|deadbolt)\b|家電|洗濯機|冷蔵庫|玄関|鍵|洗衣机|冰箱|门锁|空调|lavadora|refrigerador|puerta|cerradura|may giat|tu lanh|khoa cua|dieu hoa/,
  ],
]
export function guessIssue(note: string): Diagnosis['kind'] {
  // Let an explicit issue take priority over a floor number.
  const original = affirmed(note)
  const text = original.replace(
    /\b(?:\d+(?:st|nd|rd|th)|first|second|third|fourth|fifth|ground)[ -]floor\b/g,
    ' ',
  )
  if (smoke.test(text)) return 'heating'
  if (electrical.test(text) || arcing.test(text)) return 'electric'
  if (hasSewageBackflow(note)) return 'drain'
  return issueWords.find(([, pattern]) => pattern.test(text))?.[0] ?? (text !== original ? 'floor' : 'unknown')
}
