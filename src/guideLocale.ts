import { checkWater, emergency, guides, type Guide, type Kind } from './guide'
import type { Lang } from './locale'

// Keep image assets and their normalized annotation boxes independent of the text.
function g(
  name: string,
  desc: string,
  trade: string,
  question: string,
  options: Guide['options'],
  first: Guide['first'],
  after: Guide['after'],
): Guide {
  return { name, desc, trade, question, options, first, after }
}

const en: Record<Kind, Guide> = {
  wallpaper: g(
    'Wallpaper damage',
    'Tears, bubbles or peeling',
    'Wallpaper installer',
    'What does the wall around the damage look like?',
    [
      'Dry, with surface damage only',
      'Damp or stained',
      'The wall underneath is damaged, or I’m not sure',
    ],
    [
      'Save any loose pieces and spare wallpaper.',
      'Find out where the moisture is coming from before covering the area.',
      'Leave the wallpaper in place. Ask a professional to inspect the wall and the surface underneath.',
    ],
    [
      'Measure the damage and check for leftover wallpaper or a product code.',
      'For a small tear, hold a spare piece alongside it. If the colors differ, compare the cost of covering the entire wall.',
    ],
  ),
  leak: g(
    'Ceiling or wall leak',
    'Water stains, drips or discoloration',
    'Leak detection service',
    'Is water dripping or is the wet area spreading?',
    ['Only a dry stain remains', 'The area stays wet or drips', 'A light is wet or the ceiling is sagging'],
    [
      'Note the edges of the stain and when you noticed it. Ask building management to investigate.',
      'Stay clear of the wet area and notify the building manager immediately.',
      'Do not touch wet switches or lights. Move away from the sagging ceiling and request an urgent inspection from a safe place.',
    ],
    [
      'Upstairs pipes, shared plumbing and exterior walls are all possible sources. Wait for an inspection before attributing the leak to a particular home.',
      'After the source is fixed, check that the area dries out and stays dry. Then decide how much wallpaper needs replacing.',
    ],
  ),
  drain: g(
    'Blocked drain',
    'Slow drainage, backup or odor',
    'Drain cleaning service',
    'Which drains are affected?',
    ['One drain is slow', 'Several are blocked at once', 'Wastewater is backing up or overflowing'],
    [
      'Stop using the fixture. Look for visible debris on top of the strainer.',
      'Stop running water. Ask building management to have the shared drain inspected.',
      'Stop using water, move away from the wastewater and keep children and pets clear. Request urgent help.',
    ],
    [
      'Never mix chemicals or pour more cleaner into standing water. Tell the plumber what you have already used.',
      'Tell the plumber how many drains are affected, when the backup started and where you notice any odor.',
    ],
  ),
  moisture: g(
    'Mold or condensation',
    'Dark spots, dampness or odors',
    'Mold and moisture inspection',
    'When do you notice moisture or stains?',
    ['Near windows on cold days', 'The wall or ceiling stays wet', 'Dark spots are spreading'],
    [
      'Record when condensation appears and the indoor humidity. Check ventilation.',
      'Have leaks and plumbing checked before covering the surface.',
      'Do not dry-brush or paint over the spots. Stay clear and request an inspection.',
    ],
    [
      'A photo cannot confirm mold or its cause. Have leaks, ventilation and insulation checked together.',
      'Once the moisture source is fixed and the area is dry, decide whether the damaged finish needs replacing.',
    ],
  ),
  floor: g(
    'Flooring',
    'Scratches, dents or lifting',
    'Flooring repair',
    'Is the flooring wet or lifting?',
    ['Only the surface is scratched', 'There’s a deep gouge', 'It’s lifting or wet'],
    [
      'Photograph the scratch together with the surrounding pattern.',
      'Mark the area so no one steps on it. Ask whether just that section can be replaced.',
      'Keep foot traffic away and request an inspection for leaks and lifting.',
    ],
    [
      'Vinyl, engineered wood and solid wood need different materials. Check your installation records.',
      'Share the area to be replaced and any spare material you have. Compare repair and replacement quotes.',
    ],
  ),
  tile: g(
    'Damaged tiles',
    'Cracks, chips or loose tiles',
    'Tile repair',
    'Are the surrounding tiles damaged too?',
    [
      'One tile is cracked',
      'A crack runs across several tiles',
      'Tiles are loose or pieces are falling',
    ],
    [
      'Avoid touching the surface. Note the size and number of cracked tiles.',
      'Photograph the crack and nearby grout lines so the installer can assess the area underneath.',
      'Falling or sharp pieces may cause injury. Stay away and ask management for an urgent inspection.',
    ],
    [
      'Do not tap or remove tiles. Ask an installer to check the bond and the surface underneath.',
      'Check the size and color of spare tiles and whether the quote includes removal and disposal.',
    ],
  ),
  heating: g(
    'Heating or hot water',
    'No hot water or heating',
    'Boiler repair service',
    'What has stopped working?',
    ['Only the hot water', 'Heating has stopped too', 'I smell gas or hear an alarm'],
    [
      'Think back to whether other taps had the same problem.',
      'Note the model and any error code visible on the outside display.',
      'Do not use switches or flames. Go outside immediately and call local emergency services from a safe place.',
    ],
    [
      'Do not open the cover or adjust pipework yourself.',
      'Tell the manufacturer’s service team the code and when the problem started. Ask about callout and inspection fees separately.',
    ],
  ),
  electric: g(
    'Lights or power',
    'Outages, flickering or faulty outlets',
    'Electrician',
    'What have you noticed?',
    [
      'Just one light won’t turn on',
      'Several areas have lost power',
      'A burning smell, sparks or moisture',
    ],
    [
      'Stop using the light and leave the fixture in place.',
      'Check for a building outage notice. Tell management which areas are affected.',
      'Stay away from equipment and switches. If there is smoke, fire or immediate danger, evacuate and call local emergency services.',
    ],
    [
      'Leave wires and the electrical panel alone. Have an electrician inspect them.',
      'Report the affected areas, when the issue began and any warning signs.',
    ],
  ),
  silicone: g(
    'Sealant or grout',
    'Gaps, cracks or discoloration',
    'Caulking and grout repair',
    'What do you see around the joint?',
    ['Only surface cracks', 'Water is leaking through', 'Dark marks or an odor'],
    [
      'Note where the crack is and how long it is.',
      'Limit water use and have the source of the leak checked first.',
      'Leave the old sealant uncovered and check for moisture problems.',
    ],
    [
      'Ask a professional to check for movement in the joint or trapped moisture.',
      'Once the cause is fixed, ask whether the quote includes removal of old material and drying time.',
    ],
  ),
  fixture: g(
    'Appliances and fixtures',
    'Appliances, cabinet doors or faucets',
    'Appliance and fixture repair',
    'What is wrong?',
    ['An appliance won’t work', 'Furniture or a faucet is broken', 'Something may tip over or fall'],
    [
      'Stop using it. Record the model and any error displayed on the outside.',
      'Don’t force the damaged part. Document the whole item and the affected area.',
      'Do not try to hold it up. Move to a safe distance and notify building management.',
    ],
    [
      'Check whether the item came with the home, along with the purchase record and warranty period.',
      'Share the model or part specifications. Ask whether it can be repaired and what replacement would cost.',
    ],
  ),
  window: g(
    'Windows, doors and locks',
    'Frames, screens or locks',
    'Door and window repair',
    'What seems to be wrong?',
    [
      'A window or door won’t close properly',
      'The lock isn’t working',
      'The glass or frame feels loose',
    ],
    [
      'Do not force it open or closed. Note where it sticks or leaves a gap.',
      'Keep the access code private. Ask management or the manufacturer to inspect the lock.',
      'There is a risk of falling glass or parts. Step away, keep others clear and notify management immediately.',
    ],
    [
      'Document only what you can see safely from inside. Never lean outside.',
      'Check the specifications and ask for separate quotes for the callout and replacement parts.',
    ],
  ),
  pest: g(
    'Pests',
    'Insects, entry points or treatment',
    'Pest control',
    'Where have you seen them?',
    ['In just one room', 'Repeatedly in different rooms', 'Also in shared areas'],
    [
      'Do not touch them. Note the location and time of day.',
      'Record the rooms and frequency, then request a pest inspection.',
      'Ask management whether other homes or shared areas are affected.',
    ],
    [
      'Seal food and waste. Do not mix insecticides.',
      'Ask whether the price includes checking entry points and a follow-up visit.',
    ],
  ),
  unknown: g(
    'Other home issues',
    'Noise, odors or other concerns',
    'Home repair service',
    'How is the problem showing up?',
    ['It’s in one place', 'It repeats or affects several areas', 'There is immediate danger'],
    [
      'Record when and where you first noticed it.',
      'Tell management when it repeats and which spaces are affected.',
      'Move to a safe place. If it’s an emergency, call local emergency services.',
    ],
    [
      'Do not force or take apart faulty parts.',
      'Ask management when an inspection is possible and what they will check.',
    ],
  ),
}

const ja: Record<Kind, Guide> = {
  wallpaper: g(
    '壁紙の傷み',
    '破れ、浮き、はがれ',
    '壁紙の張り替え業者',
    '壁紙と周りの壁はどんな状態ですか？',
    ['乾いていて、傷みは表面だけ', '湿っている、またはシミがある', '下地まで傷んでいる、または不明'],
    [
      'はがれた破片と余った壁紙を取っておきましょう。',
      '上から貼る前に、水分がどこから来ているか確認しましょう。',
      '壁紙をはがさず、壁の内部と下地の点検を依頼してください。',
    ],
    [
      '傷の長さを測り、余った壁紙や施工時の品番を確認しましょう。',
      '小さな破れなら余った壁紙を当ててみましょう。色の差が大きければ一面の張り替え費用も比較しましょう。',
    ],
  ),
  leak: g(
    '天井・壁の水漏れ',
    '水ジミ、しずく、壁紙の変色',
    '漏水調査業者',
    '今も水が垂れたり、濡れた範囲が広がったりしていますか？',
    [
      '乾いたシミだけ残っている',
      '濡れたまま、または水が垂れる',
      '照明の周りが濡れている、または天井がたわんでいる',
    ],
    [
      'シミの範囲と気づいた時刻を記録し、管理会社に原因調査を依頼してください。',
      '濡れた場所から離れ、すぐに管理会社や建物の担当者に知らせてください。',
      '濡れたスイッチや照明には触れず、たわんだ天井の下から離れてください。安全な場所から緊急点検を依頼してください。',
    ],
    [
      '上階の配管、共用管、外壁などが原因として考えられます。調査が終わるまで特定の住戸が原因と決めつけないでください。',
      '原因箇所の修理後、十分に乾き再発もないことを確かめてから、壁紙をどこまで直すか決めましょう。',
    ],
  ),
  drain: g(
    '排水口の詰まり',
    '流れが遅い、逆流、悪臭',
    '排水管の詰まり修理',
    '水が流れにくいのはどこですか？',
    ['一か所だけ流れが遅い', '数か所で同時に詰まった', '汚水が逆流、またはあふれている'],
    [
      'その設備の使用を止め、目皿の上に見えるごみがないか確認してください。',
      'それ以上水を流さず、管理会社に共用管の点検を依頼してください。',
      '水の使用を止め、汚水から離れてください。子どもやペットを近づけず、緊急対応を依頼してください。',
    ],
    [
      '薬剤を混ぜたり、たまった水に薬剤を追加したりしないでください。使った製品があれば業者に伝えてください。',
      '詰まった箇所の数、逆流した時刻、においのする場所を業者に伝えましょう。',
    ],
  ),
  moisture: g(
    'カビ・結露',
    '黒い斑点、湿気、におい',
    'カビ・結露調査',
    '湿気やシミが気になるのはいつですか？',
    ['寒い日に窓際に出る', '壁や天井がずっと濡れている', '黒い斑点が広がっている'],
    [
      '結露した時刻と室内の湿度を記録し、換気の状態を確認しましょう。',
      '表面を覆う前に、水漏れや配管の不具合がないか点検を依頼してください。',
      '乾いたブラシでこすったり、塗料で覆ったりせず、離れて点検を依頼してください。',
    ],
    [
      '写真だけではカビかどうかや原因は断定できません。漏水、換気、断熱の状態も確認しましょう。',
      '水分の侵入を止め、十分に乾いてから仕上げ材の交換が必要か判断しましょう。',
    ],
  ),
  floor: g(
    '床・床材',
    '擦り傷、へこみ、浮き',
    'フローリング補修',
    '床に浮きや水濡れがありますか？',
    ['表面の擦り傷だけ', '深くえぐれた部分がある', '浮きや水濡れがある'],
    [
      '傷と周りの床の模様を一緒に撮影しましょう。',
      '踏まないよう目印を付け、部分交換が可能か確認しましょう。',
      'その場所の通行を控え、漏水と床の浮きの点検を依頼してください。',
    ],
    [
      'ビニール床、複合フローリング、無垢材では補修材が異なります。施工記録で製品名を確認しましょう。',
      '余った材料の有無と交換面積を伝え、部分補修と交換の見積もりを比べましょう。',
    ],
  ),
  tile: g(
    'タイルの破損',
    'ひび、欠け、浮き',
    'タイル補修業者',
    '隣のタイルも傷んでいますか？',
    ['一枚だけにひびがある', '複数のタイルにひびが続いている', '浮きや破片の落下がある'],
    [
      '表面には触れず、ひびのあるタイルの枚数と大きさを記録しましょう。',
      '下地の状態を判断できるよう、ひびと周りの目地を一緒に撮りましょう。',
      '落下や切り傷のおそれがあります。近づかず、管理会社に緊急点検を依頼してください。',
    ],
    [
      'タイルをたたいたりはがしたりせず、業者に接着状態と下地の点検を依頼しましょう。',
      '予備のタイルの寸法と色、撤去・処分費が見積もりに含まれるかを確認しましょう。',
    ],
  ),
  heating: g(
    '給湯・暖房',
    'お湯が出ない、暖房が止まる',
    '給湯器・暖房修理',
    'どんな症状がありますか？',
    ['お湯だけが出ない', '暖房も止まっている', 'ガス臭がする、または警報が鳴っている'],
    [
      'ほかの蛇口でも同じ症状があったか、思い出せる範囲で確認しましょう。',
      '本体外側の表示にあるエラーコードと型番を記録しましょう。',
      'スイッチや火を使わず、直ちに屋外へ避難してください。安全な場所から現地の緊急通報窓口に連絡してください。',
    ],
    [
      '本体のカバーを開けたり、配管を自分で調整したりしないでください。',
      'メーカーにエラーコードと発生時刻を伝え、出張費と点検費を分けて確認しましょう。',
    ],
  ),
  electric: g(
    '電気・照明',
    '停電、ちらつき、コンセントの異常',
    '電気工事店',
    'どんな異常がありますか？',
    ['一か所の照明だけつかない', '複数の場所で電気が使えない', '焦げ臭い、火花や水濡れがある'],
    [
      'その照明の使用を止め、器具を取り外さないでください。',
      '建物の停電のお知らせを確認し、影響範囲を管理会社に伝えましょう。',
      '設備やスイッチに触れず離れてください。煙や火など差し迫った危険があれば避難し、現地の緊急通報窓口に連絡してください。',
    ],
    [
      '配線や分電盤には触れず、電気工事の専門業者に点検を依頼してください。',
      '異常が起きた範囲、時刻、気づいた兆候を伝えましょう。',
    ],
  ),
  silicone: g(
    'シーリング・目地',
    '隙間、ひび、変色',
    'コーキング補修',
    '継ぎ目の周りはどんな状態ですか？',
    ['表面だけがひび割れている', '隙間から水が漏れる', '黒ずみやにおいがある'],
    [
      'ひび割れの位置と長さを記録しましょう。',
      '水の使用を控え、まず漏水経路の点検を依頼してください。',
      '既存のシーリングを覆わず、湿気の原因を確認しましょう。',
    ],
    [
      '継ぎ目の動きや内部の水濡れがないか、専門業者に確認を依頼しましょう。',
      '原因を解消した後、古い材料の撤去と乾燥の時間が見積もりに含まれるか確認しましょう。',
    ],
  ),
  fixture: g(
    '家電・家具・設備',
    '備え付け家電、扉、蛇口',
    '家電・家具修理',
    'どの部分に問題がありますか？',
    ['家電が動かない', '家具や蛇口が壊れた', '転倒や落下のおそれがある'],
    [
      '使用を止め、製品名と外から見えるエラー表示を記録しましょう。',
      '無理に力を加えず、故障箇所と全体の様子を記録しましょう。',
      '自分で支えようとせず、安全な距離を取って管理会社に連絡してください。',
    ],
    [
      '備え付けの設備かどうか、購入記録やメーカー保証の期間を確認しましょう。',
      '型番や部品の規格を伝え、修理できるか、交換にいくらかかるかを問い合わせましょう。',
    ],
  ),
  window: g(
    '窓・ドア・鍵',
    'サッシ、網戸、錠前',
    'サッシ・ドア修理',
    'どんな不具合がありますか？',
    ['ドアや窓が閉まりにくい', '鍵がうまく作動しない', 'ガラスや窓枠がぐらつく'],
    [
      '無理に開閉せず、引っかかる場所や隙間を記録しましょう。',
      '暗証番号を伝えず、管理会社かメーカーに点検を依頼してください。',
      '落下のおそれがあります。窓から離れ、周囲の人も近づけず、すぐ管理会社に連絡してください。',
    ],
    [
      '室内から安全に見える範囲だけを記録し、外に身を乗り出さないでください。',
      '製品の規格を確認し、出張費と部品代を分けて問い合わせましょう。',
    ],
  ),
  pest: g(
    '害虫対策',
    '虫、侵入の跡、駆除',
    '害虫駆除業者',
    'どこで見かけましたか？',
    ['一つの部屋だけ', '複数の場所で何度も見る', '共用部でも見かける'],
    [
      '直接触れず、発見した場所と時間帯を記録しましょう。',
      '見つけた場所と回数を記録し、専門業者に調査を依頼しましょう。',
      'ほかの住戸や共用部でも発生していないか、管理会社に確認しましょう。',
    ],
    [
      '食品とごみを密閉し、殺虫剤は混ぜないでください。',
      '侵入経路の調査と再訪問が料金に含まれるか確認しましょう。',
    ],
  ),
  unknown: g(
    'その他の困りごと',
    '騒音や悪臭など',
    '住宅修理業者',
    '問題はどのように起きますか？',
    ['一か所で起きる', '繰り返す、または数か所で起きる', '今すぐ危険がある'],
    [
      '最初に気づいた時刻と場所を記録しましょう。',
      '繰り返す時間帯と影響のある場所を整理して管理会社に伝えましょう。',
      '危険な場所から離れてください。緊急時は安全な場所から現地の緊急通報窓口に連絡してください。',
    ],
    [
      '故障箇所を無理に動かしたり、分解したりしないでください。',
      '点検できる日時と確認項目を建物の担当者に問い合わせましょう。',
    ],
  ),
}

const zh: Record<Kind, Guide> = {
  wallpaper: g(
    '墙纸破损',
    '撕裂、起鼓、脱落',
    '墙纸铺贴师傅',
    '墙纸和周围的墙面是什么状态？',
    ['干燥，只有表面受损', '潮湿或有水渍', '基层也有损伤，或不确定'],
    [
      '保留掉下来的碎片和剩余墙纸。',
      '先查明水分从哪里渗入，再考虑修补。',
      '不要揭下墙纸，请专业人员检查墙体内部和基层。',
    ],
    [
      '测量破损长度，查找剩余墙纸或施工时的产品编号。',
      '小面积破损可以先用余料比对。如果色差明显，也可以比较整面墙重贴的费用。',
    ],
  ),
  leak: g(
    '天花板或墙面漏水',
    '水渍、滴水、墙纸变色',
    '漏水检测',
    '现在还在滴水或扩大吗？',
    ['只剩干了的水渍', '一直潮湿或滴水', '灯具附近潮湿或天花板下垂'],
    [
      '记录水渍范围和发现时间，请物业排查原因。',
      '避开潮湿区域，马上通知物业或楼宇负责人。',
      '不要触碰潮湿的开关或灯具。远离下垂的天花板，在安全处联系紧急检修。',
    ],
    [
      '楼上管道、公用管道或外墙都有可能漏水。现场排查前不要认定是某一户造成的。',
      '修好漏水点后，确认受潮处已经干透且不再渗水，再确定墙纸修复范围。',
    ],
  ),
  drain: g(
    '下水道堵塞',
    '排水慢、返水、异味',
    '管道疏通',
    '哪里的水排不下去？',
    ['只有一处排水慢', '多处同时堵塞', '污水倒灌或溢出'],
    [
      '暂停使用该设施，查看滤网上是否有明显杂物。',
      '不要再放水，请物业检查公用排水管。',
      '停止用水，远离污水，避免儿童和宠物靠近，立即联系紧急疏通服务。',
    ],
    [
      '不要混用化学品，也不要往积水中继续加疏通剂。如已使用，请把产品名称告诉师傅。',
      '告诉师傅有几处堵塞、何时开始返水，以及哪里有异味。',
    ],
  ),
  moisture: g(
    '霉斑与结露',
    '黑点、潮湿、异味',
    '霉菌与潮湿检测',
    '什么时候会出现潮气或斑痕？',
    ['天冷时窗边有水珠', '墙面或天花板一直潮湿', '黑点在扩散'],
    [
      '记录窗边结露的时间和室内湿度，检查通风情况。',
      '覆盖表面前，先排查漏水和管道问题。',
      '不要用干刷子刷或用涂料覆盖。避开该区域，联系专业人员检查。',
    ],
    [
      '仅凭照片无法确认是否发霉或判断原因。还需要检查渗漏、通风和保温情况。',
      '排除水分来源，确认干燥后，再决定是否更换受损饰面。',
    ],
  ),
  floor: g(
    '地板与地胶',
    '划痕、凹坑、翘起',
    '地板维修',
    '地板有翘起或受潮吗？',
    ['只有表面划痕', '局部有深坑', '翘起或有水'],
    [
      '拍下划痕和周围的地板纹理。',
      '标出凹坑以免踩到，并询问能否局部更换。',
      '尽量不要在此处走动，请专业人员检查渗漏和翘起原因。',
    ],
    [
      '地胶、复合地板和实木地板需要不同的修补材料。请查阅施工记录中的产品名称。',
      '说明剩余材料和需要更换的面积，比较局部修补和更换的报价。',
    ],
  ),
  tile: g(
    '瓷砖破损',
    '裂缝、缺角、松动',
    '瓷砖维修',
    '相邻瓷砖也有损伤吗？',
    ['只有一块砖开裂', '裂缝跨过多块砖', '有瓷砖松动或碎片掉落'],
    [
      '不要触碰砖面，记录开裂瓷砖的数量和尺寸。',
      '把裂缝和周围砖缝一起拍下，以便师傅判断基层状况。',
      '有坠落或割伤风险。请勿靠近，立即联系物业紧急检查。',
    ],
    [
      '不要敲击或撬起瓷砖，请师傅检查粘接情况和基层。',
      '确认备用瓷砖的尺寸和颜色，并询问报价是否含拆除和清运。',
    ],
  ),
  heating: g(
    '热水与供暖',
    '没有热水、供暖中断',
    '热水器与供暖维修',
    '具体是什么问题？',
    ['只有热水用不了', '供暖也停了', '闻到燃气味或听到警报'],
    [
      '回想其他水龙头是否也出现过同样的问题。',
      '记录机身外部显示的故障代码和型号。',
      '不要操作开关或使用明火。立即撤到室外，在安全处拨打当地紧急求助电话。',
    ],
    ['不要自行打开机盖或调整管道。', '向厂家售后说明故障代码和发生时间，分别询问上门费和检测费。'],
  ),
  electric: g(
    '用电与照明',
    '停电、灯光闪烁、插座异常',
    '电工维修',
    '有哪些异常情况？',
    ['只有一盏灯不亮', '多个区域没电', '有焦味、火花或水迹'],
    [
      '停止使用这盏灯，不要拆卸灯具。',
      '查看楼内停电通知，向物业说明受影响的范围。',
      '远离设备和开关，不要触摸。如有冒烟、起火等紧急风险，先撤离再拨打当地紧急求助电话。',
    ],
    ['请勿自行触碰电线或配电箱，请电工检查。', '说明停电范围、开始时间和发现的异常迹象。'],
  ),
  silicone: g(
    '密封胶与填缝',
    '开缝、开裂、变色',
    '密封打胶维修',
    '接缝附近有什么情况？',
    ['只有表面开裂', '缝隙渗水', '有黑斑或异味'],
    ['记录裂缝的位置和长度。', '减少用水，先请人查明渗漏路径。', '不要覆盖旧密封胶，先检查潮湿原因。'],
    ['请师傅检查接缝是否松动、内部是否受潮。', '解决原因后，询问报价是否包含清除旧材料和干燥时间。'],
  ),
  fixture: g(
    '家电、家具与设施',
    '配套家电、柜门、水龙头',
    '家电家具维修',
    '哪里出了问题？',
    ['家电无法运转', '家具或水龙头损坏', '有倾倒或坠落风险'],
    [
      '停止使用，记录产品名称和外部可见的故障提示。',
      '不要强行操作，记录损坏部位和整体情况。',
      '不要试图用手扶住。退到安全距离并通知物业。',
    ],
    [
      '确认是否为房屋原配物品，并查看购买记录和保修期。',
      '提供型号或零件规格，询问能否维修以及更换费用。',
    ],
  ),
  window: g(
    '门窗与门锁',
    '窗框、纱窗、门锁',
    '门窗维修',
    '使用时有什么问题？',
    ['门窗关不严', '门锁或锁扣异常', '玻璃或窗框晃动'],
    [
      '不要强行开关，记录卡住的位置和缝隙。',
      '不要透露密码，请物业或厂家检查。',
      '有坠落风险。远离窗户，提醒他人不要靠近，并立即通知物业。',
    ],
    [
      '只记录从室内能安全看到的部分，不要将身体探出窗外。',
      '确认产品规格，分别询问上门费和更换零件的费用。',
    ],
  ),
  pest: g(
    '虫害防治',
    '虫子、进入痕迹、消杀',
    '专业除虫',
    '在哪里发现的？',
    ['只在一个房间', '多个地方反复出现', '公共区域也有'],
    [
      '不要直接触碰，记下发现的地点和时间。',
      '记录房间和出现次数，请专业人员检查。',
      '向物业了解邻居家和公共区域是否也有相同情况。',
    ],
    ['密封食物和垃圾，不要自行混用杀虫剂。', '询问费用是否包括查找进入途径和复查。'],
  ),
  unknown: g(
    '其他居住问题',
    '噪音、异味等',
    '房屋维修',
    '问题是怎样出现的？',
    ['只在一个地方出现', '反复出现或涉及多处', '有紧迫危险'],
    [
      '记录首次发现的时间和地点。',
      '向物业说明反复出现的时段和受影响的区域。',
      '离开危险区域，转移到安全处。紧急情况下请拨打当地紧急求助电话。',
    ],
    ['不要强行操作或拆开故障部件。', '向物业或楼宇负责人询问可安排的检查时间和检查项目。'],
  ),
}

const es: Record<Kind, Guide> = {
  wallpaper: g(
    'Papel pintado',
    'Desgarros, burbujas o desprendimientos',
    'Instalación de papel pintado',
    '¿Cómo están el papel y la pared alrededor del daño?',
    ['Secos, con daños superficiales', 'Hay humedad o manchas', 'La base está dañada o no lo sé'],
    [
      'Guarda los trozos sueltos y el papel sobrante.',
      'Averigua de dónde viene la humedad antes de cubrir la zona.',
      'No retires el papel. Pide que revisen la base y el interior de la pared.',
    ],
    [
      'Mide el daño y busca papel sobrante o la referencia del producto.',
      'Si la rotura es pequeña, compara un retal con la pared. Si cambia mucho el color, pide también precio para empapelar esa pared entera.',
    ],
  ),
  leak: g(
    'Filtraciones',
    'Manchas, goteo o decoloración en paredes y techos',
    'Detección de fugas de agua',
    '¿Sigue goteando o se está extendiendo la humedad?',
    [
      'Solo queda una mancha seca',
      'Sigue húmedo o gotea',
      'Hay humedad junto a una luz o el techo se hunde',
    ],
    [
      'Anota el contorno de la mancha y cuándo la viste. Pide una revisión a la administración del edificio.',
      'Aléjate de la zona mojada y avisa de inmediato al responsable del edificio.',
      'No toques interruptores ni luces mojadas. Sal de debajo del techo hundido y pide una revisión urgente desde un lugar seguro.',
    ],
    [
      'La causa puede estar en las tuberías del piso superior, en las comunes o en la fachada. Espera a la inspección antes de atribuirla a una vivienda.',
      'Tras reparar la fuga, comprueba que la zona se seque y que no vuelva la humedad. Luego decide cuánto papel hay que reponer.',
    ],
  ),
  drain: g(
    'Desagües atascados',
    'Desagüe lento, reflujo o mal olor',
    'Desatascos de tuberías',
    '¿Dónde no se va el agua?',
    [
      'Solo un desagüe va lento',
      'Varios se han atascado a la vez',
      'Las aguas residuales suben o se desbordan',
    ],
    [
      'Deja de usar ese punto y mira si hay residuos visibles sobre la rejilla.',
      'No dejes correr más agua. Pide que revisen las tuberías comunes del edificio.',
      'Deja de usar agua y aléjate de las aguas residuales. Mantén lejos a menores y mascotas y pide asistencia urgente.',
    ],
    [
      'No mezcles productos ni añadas desatascador al agua acumulada. Indica al profesional qué productos has usado.',
      'Anota cuántos desagües fallan, cuándo empezó el reflujo y dónde huele mal. Comparte esos datos con el profesional.',
    ],
  ),
  moisture: g(
    'Moho o condensación',
    'Puntos oscuros, humedad u olor',
    'Inspección de humedades y moho',
    '¿Cuándo notas humedad o manchas?',
    [
      'Junto a las ventanas cuando hace frío',
      'La pared o el techo siguen húmedos',
      'Los puntos oscuros se extienden',
    ],
    [
      'Anota a qué hora aparece el vaho y la humedad del ambiente. Revisa la ventilación.',
      'Antes de cubrir la superficie, pide que comprueben si hay fugas o problemas en las tuberías.',
      'No cepilles las manchas en seco ni las tapes con pintura. Aléjate y pide una inspección.',
    ],
    [
      'Una foto no basta para confirmar si hay moho ni su causa. Conviene revisar filtraciones, ventilación y aislamiento.',
      'Una vez eliminada la entrada de agua, deja secar la zona y valora si hace falta cambiar el acabado.',
    ],
  ),
  floor: g(
    'Suelos',
    'Arañazos, hendiduras o zonas levantadas',
    'Reparación de suelos',
    '¿El suelo está húmedo o levantado?',
    ['Solo hay arañazos superficiales', 'Hay una hendidura profunda', 'Está levantado o húmedo'],
    [
      'Fotografía el arañazo junto con el dibujo del suelo.',
      'Señala la zona para evitar pisarla y consulta si se puede cambiar solo esa parte.',
      'Evita pasar por ahí y pide que revisen posibles fugas y el levantamiento del suelo.',
    ],
    [
      'El vinilo, la madera multicapa y la madera maciza requieren materiales distintos. Busca el nombre en los documentos de instalación.',
      'Indica el área afectada y si tienes material sobrante. Compara el precio de reparar y de sustituir.',
    ],
  ),
  tile: g(
    'Azulejos y baldosas',
    'Grietas, roturas o piezas sueltas',
    'Reparación de azulejos',
    '¿Hay daños en las piezas de al lado?',
    [
      'Solo una pieza está agrietada',
      'La grieta atraviesa varias piezas',
      'Hay piezas sueltas o caen fragmentos',
    ],
    [
      'No toques la superficie. Anota el tamaño y la cantidad de piezas agrietadas.',
      'Fotografía la grieta junto con las juntas cercanas para facilitar la evaluación de la base.',
      'Pueden caer piezas o causar cortes. Aléjate y pide una inspección urgente al responsable del edificio.',
    ],
    [
      'No golpees ni retires las piezas. Pide a un profesional que revise la adherencia y la base.',
      'Comprueba el tamaño y color de las piezas de repuesto y si el presupuesto incluye retirada y gestión de residuos.',
    ],
  ),
  heating: g(
    'Calefacción y agua caliente',
    'Falta de agua caliente o calefacción',
    'Reparación de calderas',
    '¿Qué problema hay?',
    ['Solo falla el agua caliente', 'Tampoco hay calefacción', 'Huele a gas o suena una alarma'],
    [
      'Intenta recordar si pasaba lo mismo en otros grifos.',
      'Anota el modelo y el código de error visible en la pantalla exterior.',
      'No uses interruptores ni llamas. Sal al exterior de inmediato y llama a los servicios de emergencia locales desde un lugar seguro.',
    ],
    [
      'No abras la carcasa ni ajustes las tuberías.',
      'Indica al servicio técnico el código y cuándo empezó el fallo. Pregunta por separado por el desplazamiento y la revisión.',
    ],
  ),
  electric: g(
    'Luces y electricidad',
    'Cortes, parpadeos o enchufes defectuosos',
    'Electricista',
    '¿Qué señales has notado?',
    ['Solo falla una luz', 'No hay corriente en varias zonas', 'Hay olor a quemado, chispas o humedad'],
    [
      'Deja de usar esa luz y no desmontes la lámpara.',
      'Consulta los avisos de cortes en el edificio e informa de las zonas afectadas.',
      'Aléjate de equipos e interruptores sin tocarlos. Ante humo, fuego o peligro inmediato, evacúa y llama a los servicios de emergencia locales.',
    ],
    [
      'No toques los cables ni el cuadro eléctrico. Pide una revisión a un electricista.',
      'Indica las zonas afectadas, la hora del fallo y las señales de alerta.',
    ],
  ),
  silicone: g(
    'Silicona y juntas',
    'Huecos, grietas o cambios de color',
    'Sellado de juntas con silicona',
    '¿Qué notas junto a la junta?',
    ['Solo hay grietas superficiales', 'Se filtra agua por la ranura', 'Hay manchas oscuras o mal olor'],
    [
      'Anota dónde está la grieta y cuánto mide.',
      'Reduce el uso de agua y pide que localicen primero la filtración.',
      'No cubras la silicona vieja. Pide que investiguen el origen de la humedad.',
    ],
    [
      'Pide que revisen si la junta se mueve o hay humedad en el interior.',
      'Una vez resuelta la causa, confirma que el presupuesto incluya la retirada del material anterior y el tiempo de secado.',
    ],
  ),
  fixture: g(
    'Aparatos y mobiliario',
    'Electrodomésticos, puertas de armario o grifos',
    'Reparación de muebles y electrodomésticos',
    '¿Qué se ha estropeado?',
    ['No funciona un electrodoméstico', 'Se rompió un mueble o un grifo', 'Algo podría volcarse o caer'],
    [
      'Deja de usar el aparato y anota el modelo y cualquier error visible.',
      'No fuerces la pieza. Documenta el daño de cerca y el objeto completo.',
      'No intentes sujetarlo. Mantente a una distancia segura y avisa al responsable del edificio.',
    ],
    [
      'Comprueba si venía con la vivienda y revisa la factura y la garantía del fabricante.',
      'Indica el modelo o las medidas de la pieza. Pregunta si se puede reparar y cuánto costaría sustituirla.',
    ],
  ),
  window: g(
    'Puertas, ventanas y cerraduras',
    'Marcos, mosquiteras o cerraduras',
    'Reparación de puertas y ventanas',
    '¿Qué falla?',
    [
      'No cierra bien una puerta o ventana',
      'Falla el cierre o la cerradura',
      'El cristal o el marco se mueven',
    ],
    [
      'No fuerces la apertura ni el cierre. Anota dónde se atasca o queda un hueco.',
      'No compartas el código de acceso. Pide una revisión al administrador o al fabricante.',
      'Hay riesgo de caída. Aléjate de la ventana, impide que otros se acerquen y avisa al responsable de inmediato.',
    ],
    [
      'Documenta solo lo que puedas ver sin riesgo desde dentro. No te asomes.',
      'Confirma las especificaciones y pide por separado el coste del desplazamiento y de los repuestos.',
    ],
  ),
  pest: g(
    'Plagas',
    'Insectos, rastros de entrada o desinfección',
    'Control de plagas',
    '¿Dónde los has visto?',
    ['En una sola habitación', 'Varias veces en distintos lugares', 'También en zonas comunes'],
    [
      'No los toques. Anota el lugar y la hora en que los viste.',
      'Registra dónde y cuántas veces aparecen. Pide una inspección profesional.',
      'Pregunta al administrador si ocurre también en otras viviendas o en las zonas comunes.',
    ],
    [
      'Cierra bien los recipientes de comida y basura. No mezcles insecticidas.',
      'Pregunta si el precio incluye localizar los puntos de entrada y una visita de seguimiento.',
    ],
  ),
  unknown: g(
    'Otros problemas',
    'Ruidos, olores u otras molestias',
    'Reparaciones del hogar',
    '¿Cómo se presenta el problema?',
    ['En un lugar concreto', 'Se repite o afecta a varias zonas', 'Hay peligro inmediato'],
    [
      'Anota cuándo y dónde lo notaste por primera vez.',
      'Informa al administrador de los horarios en que se repite y los lugares afectados.',
      'Aléjate del peligro. En una emergencia, llama a los servicios de emergencia locales desde un lugar seguro.',
    ],
    [
      'No fuerces ni desmontes las piezas averiadas.',
      'Pregunta al responsable del edificio cuándo puede hacer una revisión y qué comprobará.',
    ],
  ),
}

const vi: Record<Kind, Guide> = {
  wallpaper: g(
    'Giấy dán tường',
    'Rách, phồng hoặc bong tróc',
    'Thợ dán tường',
    'Giấy dán và phần tường xung quanh thế nào?',
    ['Khô, chỉ hỏng bề mặt', 'Ẩm hoặc có vết ố', 'Hỏng cả lớp nền hoặc chưa rõ'],
    [
      'Giữ lại các mảnh đã bong và phần giấy còn thừa.',
      'Tìm nguyên nhân thấm nước trước khi dán đè.',
      'Đừng bóc giấy. Hãy nhờ thợ kiểm tra lớp nền và bên trong tường.',
    ],
    [
      'Đo chiều dài vết hỏng và tìm giấy thừa hoặc mã sản phẩm đã dùng.',
      'Nếu vết rách nhỏ, thử áp mảnh giấy thừa lên để so màu. Nếu màu lệch nhiều, hãy so sánh cả chi phí dán lại một mặt tường.',
    ],
  ),
  leak: g(
    'Thấm dột trần, tường',
    'Vết ố, nước nhỏ giọt hoặc giấy đổi màu',
    'Dịch vụ dò rò rỉ nước',
    'Nước còn nhỏ giọt hay vết ẩm đang lan ra không?',
    ['Chỉ còn vết ố đã khô', 'Vẫn ướt hoặc nhỏ giọt', 'Gần đèn bị ướt hoặc trần bị võng'],
    [
      'Ghi lại phạm vi vết ố và lúc phát hiện. Báo ban quản lý để tìm nguyên nhân.',
      'Tránh vùng ướt và báo ngay cho ban quản lý hoặc người phụ trách tòa nhà.',
      'Không chạm vào công tắc hoặc đèn bị ướt. Rời khỏi khu vực trần võng và yêu cầu kiểm tra khẩn cấp từ nơi an toàn.',
    ],
    [
      'Nước có thể đến từ ống tầng trên, ống chung hoặc tường ngoài. Chưa thể quy nguyên nhân cho một căn hộ cụ thể khi chưa kiểm tra.',
      'Sau khi sửa chỗ rò, cần xác nhận khu vực đã khô và không thấm lại rồi mới quyết định diện tích giấy dán cần thay.',
    ],
  ),
  drain: g(
    'Tắc đường thoát nước',
    'Thoát chậm, trào ngược hoặc có mùi',
    'Thông tắc đường ống',
    'Nước không thoát ở đâu?',
    ['Chỉ một chỗ thoát chậm', 'Nhiều chỗ tắc cùng lúc', 'Nước thải trào ngược hoặc tràn ra'],
    [
      'Ngừng sử dụng thiết bị đó. Xem trên lưới lọc có rác nhìn thấy được không.',
      'Không xả thêm nước. Đề nghị ban quản lý kiểm tra đường ống chung.',
      'Ngừng dùng nước, tránh xa nước thải, không để trẻ em và thú nuôi đến gần. Gọi hỗ trợ khẩn cấp.',
    ],
    [
      'Không trộn hóa chất hoặc đổ thêm chất thông tắc vào nước đọng. Cho thợ biết đã dùng sản phẩm nào.',
      'Báo cho thợ số chỗ bị tắc, thời điểm nước trào ngược và nơi có mùi.',
    ],
  ),
  moisture: g(
    'Nấm mốc và đọng sương',
    'Đốm đen, ẩm hoặc có mùi',
    'Kiểm tra ẩm mốc',
    'Khi nào bạn thấy ẩm hoặc có vết ố?',
    ['Quanh cửa sổ vào ngày lạnh', 'Tường hoặc trần luôn ướt', 'Các đốm đen đang lan rộng'],
    [
      'Ghi lại thời điểm đọng sương và độ ẩm trong nhà. Kiểm tra tình trạng thông gió.',
      'Hãy kiểm tra rò rỉ và đường ống trước khi che bề mặt.',
      'Không chà khô hoặc sơn đè lên các đốm. Tránh xa và yêu cầu kiểm tra.',
    ],
    [
      'Chỉ qua ảnh chưa thể xác định đó có phải nấm mốc hay nguyên nhân là gì. Cần kiểm tra cả rò rỉ, thông gió và cách nhiệt.',
      'Ngăn nguồn ẩm, xác nhận khu vực đã khô rồi quyết định có cần thay lớp hoàn thiện hay không.',
    ],
  ),
  floor: g(
    'Sàn nhà',
    'Trầy xước, lõm hoặc bong phồng',
    'Thợ sửa sàn nhà',
    'Sàn có bị phồng hoặc ướt không?',
    ['Chỉ xước bề mặt', 'Có chỗ lõm sâu', 'Bị phồng hoặc ướt'],
    [
      'Chụp vết xước cùng với hoa văn sàn xung quanh.',
      'Đánh dấu chỗ lõm để tránh giẫm lên và hỏi xem có thể thay riêng phần đó không.',
      'Hạn chế đi qua khu vực đó. Nhờ kiểm tra rò rỉ và nguyên nhân sàn bị phồng.',
    ],
    [
      'Sàn nhựa, gỗ kỹ thuật và gỗ tự nhiên cần vật liệu sửa khác nhau. Tìm tên sản phẩm trong hồ sơ thi công.',
      'Cho thợ biết diện tích cần thay và vật liệu còn dư. So sánh báo giá sửa cục bộ với thay mới.',
    ],
  ),
  tile: g(
    'Gạch ốp lát',
    'Nứt, mẻ hoặc bong',
    'Thợ sửa gạch ốp lát',
    'Các viên bên cạnh cũng bị hỏng không?',
    ['Chỉ nứt một viên', 'Vết nứt kéo qua nhiều viên', 'Gạch bị bong hoặc rơi mảnh'],
    [
      'Không chạm vào bề mặt. Ghi lại số lượng và kích thước gạch nứt.',
      'Chụp cả vết nứt và đường ron xung quanh để thợ đánh giá lớp nền.',
      'Mảnh gạch có thể rơi hoặc gây đứt tay. Tránh xa và báo ban quản lý kiểm tra khẩn cấp.',
    ],
    [
      'Không gõ hoặc cạy gạch. Nhờ thợ kiểm tra độ bám dính và lớp nền.',
      'Kiểm tra kích thước và màu gạch dư. Hỏi xem chi phí có bao gồm tháo dỡ và thu gom phế thải không.',
    ],
  ),
  heating: g(
    'Sưởi và nước nóng',
    'Mất nước nóng hoặc ngừng sưởi',
    'Sửa máy nước nóng và hệ thống sưởi',
    'Bạn gặp vấn đề gì?',
    ['Chỉ mất nước nóng', 'Hệ thống sưởi cũng ngừng', 'Có mùi khí gas hoặc chuông báo động'],
    [
      'Thử nhớ xem các vòi khác có gặp tình trạng tương tự không.',
      'Ghi lại mã máy và mã lỗi hiển thị bên ngoài thiết bị.',
      'Không bật tắt công tắc hoặc dùng lửa. Ra ngoài ngay và gọi dịch vụ khẩn cấp tại địa phương từ nơi an toàn.',
    ],
    [
      'Không tự mở vỏ máy hoặc điều chỉnh đường ống.',
      'Báo mã lỗi và thời điểm xảy ra cho trung tâm bảo hành. Hỏi riêng phí đến tận nơi và phí kiểm tra.',
    ],
  ),
  electric: g(
    'Điện và đèn',
    'Mất điện, đèn nhấp nháy hoặc ổ cắm lỗi',
    'Thợ điện',
    'Bạn thấy dấu hiệu nào?',
    ['Chỉ một đèn không sáng', 'Nhiều nơi bị mất điện', 'Có mùi khét, tia lửa hoặc nước'],
    [
      'Ngừng dùng đèn đó và không tháo đèn.',
      'Xem thông báo mất điện của tòa nhà và báo ban quản lý các khu vực bị ảnh hưởng.',
      'Tránh xa thiết bị và công tắc, không chạm vào. Nếu có khói, lửa hoặc nguy hiểm trước mắt, hãy sơ tán rồi gọi dịch vụ khẩn cấp tại địa phương.',
    ],
    [
      'Không tự chạm vào dây điện hoặc tủ điện. Hãy nhờ thợ điện kiểm tra.',
      'Cho biết phạm vi mất điện, thời điểm bắt đầu và các dấu hiệu bất thường.',
    ],
  ),
  silicone: g(
    'Keo silicone và ron',
    'Hở, nứt hoặc đổi màu',
    'Thợ trám keo silicone',
    'Quanh khe nối có dấu hiệu gì?',
    ['Chỉ nứt bề mặt', 'Nước rò qua khe', 'Có vết đen hoặc mùi lạ'],
    [
      'Ghi lại vị trí và chiều dài vết nứt.',
      'Hạn chế dùng nước và nhờ kiểm tra đường nước thấm trước.',
      'Không trám đè lên keo cũ. Hãy xác định nguyên nhân gây ẩm.',
    ],
    [
      'Nhờ thợ kiểm tra xem mối nối có xê dịch hay bị ướt bên trong không.',
      'Sau khi xử lý nguyên nhân, hỏi xem báo giá đã tính việc loại bỏ keo cũ và thời gian chờ khô chưa.',
    ],
  ),
  fixture: g(
    'Đồ đạc và thiết bị',
    'Đồ điện gia dụng, cánh tủ hoặc vòi nước',
    'Sửa đồ gia dụng và nội thất',
    'Bộ phận nào có vấn đề?',
    ['Thiết bị điện không hoạt động', 'Đồ nội thất hoặc vòi nước bị hỏng', 'Có nguy cơ đổ hoặc rơi'],
    [
      'Ngừng sử dụng và ghi lại tên sản phẩm cùng mã lỗi nhìn thấy bên ngoài.',
      'Không cố dùng sức. Ghi lại cả chỗ hỏng và toàn bộ đồ vật.',
      'Không cố đỡ bằng tay. Lùi ra khoảng cách an toàn và báo ban quản lý.',
    ],
    [
      'Kiểm tra xem đồ có được trang bị sẵn không, đồng thời xem hóa đơn và thời hạn bảo hành.',
      'Cung cấp mã máy hoặc thông số linh kiện. Hỏi xem có sửa được không và chi phí thay mới.',
    ],
  ),
  window: g(
    'Cửa và khóa',
    'Cửa sổ, lưới chống côn trùng, khóa cửa',
    'Sửa cửa sổ và cửa ra vào',
    'Bạn gặp khó khăn gì?',
    ['Cửa ra vào hoặc cửa sổ khó đóng', 'Khóa hoặc chốt có vấn đề', 'Kính hoặc khung cửa bị lung lay'],
    [
      'Không cố đóng mở. Ghi lại chỗ kẹt và khe hở.',
      'Không chia sẻ mã mở cửa. Đề nghị ban quản lý hoặc hãng kiểm tra.',
      'Có nguy cơ rơi. Tránh xa cửa sổ, không để người khác đến gần và báo ban quản lý ngay.',
    ],
    [
      'Chỉ ghi nhận phần nhìn thấy an toàn từ bên trong. Không nhoài người ra ngoài.',
      'Kiểm tra thông số sản phẩm và hỏi riêng phí đến tận nơi với phí thay linh kiện.',
    ],
  ),
  pest: g(
    'Côn trùng gây hại',
    'Côn trùng, dấu vết xâm nhập, xử lý',
    'Dịch vụ diệt côn trùng',
    'Bạn phát hiện ở đâu?',
    ['Chỉ trong một phòng', 'Nhiều lần ở nhiều nơi', 'Cả ở khu vực chung'],
    [
      'Không chạm trực tiếp. Ghi lại nơi và thời điểm phát hiện.',
      'Ghi rõ từng phòng và số lần phát hiện. Yêu cầu đơn vị chuyên môn kiểm tra.',
      'Hỏi ban quản lý xem căn hộ khác hoặc khu vực chung có gặp tình trạng tương tự không.',
    ],
    [
      'Đậy kín thực phẩm và rác. Không tự trộn thuốc diệt côn trùng.',
      'Hỏi xem giá đã bao gồm kiểm tra đường xâm nhập và tái kiểm tra chưa.',
    ],
  ),
  unknown: g(
    'Vấn đề khác trong nhà',
    'Tiếng ồn, mùi lạ hoặc vấn đề khác',
    'Dịch vụ sửa nhà',
    'Vấn đề xảy ra như thế nào?',
    ['Ở một nơi', 'Lặp lại hoặc xảy ra ở nhiều nơi', 'Có nguy hiểm ngay trước mắt'],
    [
      'Ghi lại thời gian và nơi phát hiện đầu tiên.',
      'Báo ban quản lý các khung giờ lặp lại và khu vực bị ảnh hưởng.',
      'Rời khỏi khu vực nguy hiểm. Nếu khẩn cấp, hãy gọi dịch vụ khẩn cấp tại địa phương từ nơi an toàn.',
    ],
    [
      'Không cố tác động hoặc tháo rời bộ phận bị hỏng.',
      'Hỏi ban quản lý hoặc người phụ trách tòa nhà về thời gian và hạng mục kiểm tra.',
    ],
  ),
}

const translated = { en, ja, zh, es, vi }
const localEmergency: Partial<Record<Kind, string>> = {
  heating:
    '스위치나 불을 사용하지 말고 즉시 밖으로 대피하세요. 안전한 곳에서 현지 긴급 신고 기관에 연락하세요.',
  electric:
    '설비나 스위치에 손대지 말고 떨어지세요. 연기나 불꽃 등 긴급 위험이 있으면 대피한 뒤 현지 긴급 신고 기관에 연락하세요.',
  unknown:
    '위험한 곳을 벗어나 안전한 장소로 이동하세요. 긴급한 상황이면 현지 긴급 신고 기관에 연락하세요.',
}

const extra: Record<Lang, { urgent: Guide['after']; substrate: Guide['after'] }> = {
  ko: {
    urgent: [
      '추가 사진을 찍으려고 다시 접근하지 마세요.',
      '안전이 확인된 뒤 관리 담당자에게 발생 위치와 시간을 전달하세요.',
    ],
    substrate: [
      '습기와 벽면의 단단함을 전문가가 먼저 확인해야 해요.',
      '점검이 끝나기 전에는 기존 벽지를 떼거나 새 벽지를 덧대지 마세요.',
    ],
  },
  en: {
    urgent: [
      'Do not go back for more photos.',
      'Once it’s safe, tell building management where and when it happened.',
    ],
    substrate: [
      'Have a professional check the wall for moisture and soft spots.',
      'Do not strip the old wallpaper or put up new paper before the inspection.',
    ],
  },
  ja: {
    urgent: [
      '写真を撮るために近づき直さないでください。',
      '安全が確認できたら、発生場所と時刻を管理会社に伝えてください。',
    ],
    substrate: [
      '専門業者に壁の湿気と下地の強度を確認してもらいましょう。',
      '点検が終わるまで、古い壁紙をはがしたり新しい壁紙を重ねて貼ったりしないでください。',
    ],
  },
  zh: {
    urgent: ['不要为了补拍照片再次靠近。', '确认安全后，向物业说明发生的地点和时间。'],
    substrate: [
      '先请专业人员检查墙面是否潮湿、基层是否牢固。',
      '检查完成前，不要揭掉旧墙纸或加贴新墙纸。',
    ],
  },
  es: {
    urgent: [
      'No vuelvas a acercarte para hacer más fotos.',
      'Cuando sea seguro, comunica al responsable del edificio dónde y cuándo ocurrió.',
    ],
    substrate: [
      'Pide que un profesional compruebe la humedad y la firmeza de la pared.',
      'No retires el papel ni pegues otra capa antes de la revisión.',
    ],
  },
  vi: {
    urgent: [
      'Đừng quay lại gần để chụp thêm ảnh.',
      'Khi đã an toàn, hãy báo cho ban quản lý địa điểm và thời gian xảy ra.',
    ],
    substrate: [
      'Nhờ thợ kiểm tra độ ẩm và độ chắc của tường trước.',
      'Không bóc giấy cũ hoặc dán thêm giấy mới trước khi kiểm tra xong.',
    ],
  },
}

export function guideFor(kind: Kind, lang: Lang): Guide {
  const source = guides[kind]
  if (lang !== 'ko') return { ...source, ...translated[lang][kind] }
  const third = localEmergency[kind]
  return third ? { ...source, first: [source.first[0], source.first[1], third] } : source
}

export function planFor(kind: Kind, answer: number, lang: Lang): string[] {
  const guide = guideFor(kind, lang)
  const first = guide.first[answer] ?? guide.first[0]
  if (emergency(kind, answer)) return [first, ...extra[lang].urgent]
  if (checkWater(kind, answer)) return [first, ...guideFor('leak', lang).after]
  if (kind === 'wallpaper' && answer === 2) return [first, ...extra[lang].substrate]
  return [first, ...guide.after]
}
