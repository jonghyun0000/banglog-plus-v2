import type { Lang } from './locale'
import type { Kind } from './guide'

type Detail = [label: string, note: string, next: string]
export type DetailKind = Exclude<Kind, 'wallpaper' | 'leak' | 'drain'>
type Diagram = {
  example: string
  location: string
  dims: [width: string, depth: string, height: string, damage: string]
  scope: Record<'wall' | 'room' | 'patch', string>
  wallNote: [string, string, string]
  pipes: [above: string, main: string, below: string]
  leak: [string, string, string]
  leakNote: [string, string]
  sinks: [string, string]
  drains: [string, string, string]
  drainNote: [string, string, string]
} & Record<DetailKind, [Detail, Detail, Detail]>

export const diagrams: Record<Lang, Diagram> = {
  ko: {
    example: '도식 예시',
    location: '위치 예시',
    dims: ['가로', '깊이', '높이', '손상'],
    scope: { patch: '부분 보수', wall: '한 면 도배', room: '방 전체 도배' },
    wallNote: [
      '파란 선 안이 작업 범위',
      '덧붙이기 전 수분 원인부터 점검',
      '벽지 안쪽과 바탕면 점검 우선',
    ],
    pipes: ['위층 배관', '공용관', '아래층'],
    leak: ['마른 얼룩', '물방울·번짐', '젖은 곳 접근 금지'],
    leakNote: ['점검 위치 예시  ·  원인은 현장 확인 필요', '천장 아래를 벗어나 긴급 점검 요청'],
    sinks: ['세면대', '싱크대'],
    drains: ['한 곳만 느릴 때', '여러 곳이 막힐 때', '오수가 올라올 때'],
    drainNote: [
      '느린 곳의 거름망 겉면 확인',
      '물 사용 중지  ·  공용 배관 점검 요청',
      '오수 접촉 금지  ·  긴급 출동 요청',
    ],
    tile: [
      ['타일 한 장', '크기·개수 기록', '금이 보이는 타일 범위 기록'],
      ['이어진 균열', '줄눈까지 확인', '인접 타일과 바탕면 점검 요청'],
      ['들뜬 타일', '접근 금지', '낙하·베임 위험  ·  안전한 곳으로 이동'],
    ],
    floor: [
      ['표면 긁힘', '무늬와 함께 촬영', '같은 무늬의 남은 자재 확인'],
      ['깊게 파인 곳', '주변 통행 주의', '파인 부분을 밟지 않도록 주의'],
      ['들뜸·물기', '통행 최소화', '교체 전에 누수·들뜸 원인 점검'],
    ],
    silicone: [
      ['갈라진 틈', '길이와 위치 기록', '접합부의 움직임과 습기 확인 요청'],
      ['틈 주변 물기', '물 사용 줄이기', '시공 전 수분 유입 경로 점검'],
      ['검은 얼룩', '덧칠 금지', '이음부의 습기 원인 점검 요청'],
    ],
    moisture: [
      ['창가 물방울', '시간·습도 기록', '환기 상태와 물방울 발생 시간 확인'],
      ['계속 젖는 벽', '물기 원인 확인', '표면을 덮기 전 누수 여부 점검'],
      ['번지는 반점', '문지르지 않기', '사진만으로 곰팡이 확정 불가  ·  점검 요청'],
    ],
    window: [
      ['창틀과 문 틈', '걸리는 곳 기록', '억지로 여닫지 말고 걸린 위치 기록'],
      ['잠금장치', '비밀번호 비공개', '제조사나 관리실에 잠금장치 점검 요청'],
      ['흔들리는 창틀', '접근 금지', '창가에서 물러나 긴급 점검 요청'],
    ],
    heating: [
      ['온수 사용처', '욕실·주방', '온수 증상이 있었던 수전 기록'],
      ['난방과 온수', '기기 외부 표시', '보일러 외부의 오류 코드 확인'],
      ['가스 냄새·경보', '즉시 실외 대피', '스위치 사용 금지  ·  밖에서 현지 긴급 신고'],
    ],
    electric: [
      ['조명 한 곳', '등기구 예시', '사용을 멈추고 등기구 분리 금지'],
      ['여러 공간', '정전 범위', '건물 정전 안내 확인 후 관리실에 전달'],
      ['위험 징후', '설비 접근 금지', '연기·불꽃이 나면 대피 후 현지 긴급 신고'],
    ],
    fixture: [
      ['가전제품', '외부 표시창', '제품명과 겉에 표시된 오류 기록'],
      ['가구·수전', '고장 위치', '억지로 움직이지 말고 점검 요청'],
      ['낙하 위험', '주변 접근 금지', '가구를 직접 받치지 말고 안전거리 확보'],
    ],
    pest: [
      ['한 공간', '최초 발견 위치', '직접 만지지 말고 장소와 시간 기록'],
      ['여러 공간', '반복 발생 위치', '공간별 발견 횟수를 방역 업체에 전달'],
      ['공용부 포함', '복도·출입구', '관리실에 다른 세대의 발생 여부 확인'],
    ],
    unknown: [
      ['최초 발생 지점', '한 공간', '문제가 시작된 위치와 시간 기록'],
      ['반복 발생', '여러 공간', '공간별 발생 시각과 횟수 기록'],
      ['위험 구역', '즉시 벗어나기', '긴급한 상황이면 안전한 곳에서 현지 긴급 신고'],
    ],
  },
  en: {
    example: 'Illustration',
    location: 'Example locations',
    dims: ['Width', 'Depth', 'Height', 'Damage'],
    scope: { patch: 'Patch', wall: 'One wall', room: 'Entire room' },
    wallNote: [
      'Blue outline shows the work area',
      'Check for moisture before patching',
      'Inspect the wall beneath the paper first',
    ],
    pipes: ['Upstairs pipes', 'Shared pipe', 'Unit below'],
    leak: ['Dry stain', 'Drips or spreading', 'Avoid the wet area'],
    leakNote: [
      'Possible sources only · An inspection is needed',
      'Move clear of the ceiling and get urgent help',
    ],
    sinks: ['Washbasin', 'Kitchen sink'],
    drains: ['One slow drain', 'Several blocked drains', 'Sewage backup'],
    drainNote: [
      'Look for debris on the strainer',
      'Stop water use · Request a shared drain check',
      'Avoid wastewater and request urgent help',
    ],
    tile: [
      ['One tile', 'Size and count', 'Record the extent of the crack'],
      ['Long crack', 'Check grout lines', 'Have nearby tiles and the base inspected'],
      ['Loose tiles', 'Keep away', 'Move away from falling or sharp pieces'],
    ],
    floor: [
      ['Scratch', 'Include the grain', 'Check for spare matching material'],
      ['Deep gouge', 'Watch your step', 'Avoid stepping on the damaged area'],
      ['Wet or lifted', 'Keep off', 'Check for leaks and lifting before replacement'],
    ],
    silicone: [
      ['Cracked joint', 'Length and place', 'Ask about joint movement and moisture'],
      ['Wet joint', 'Use less water', 'Locate the leak before resealing'],
      ['Dark marks', 'Do not cover', 'Get the source of the moisture checked'],
    ],
    moisture: [
      ['Window mist', 'Time and humidity', 'Check ventilation and note when it happens'],
      ['Damp wall', 'Check the source', 'Check for leaks before covering the wall'],
      ['More spots', 'Do not scrub', 'A photo cannot confirm mold · Get it checked'],
    ],
    window: [
      ['Frame gap', 'Note where it sticks', 'Do not force the door or window'],
      ['Lock', 'Keep codes private', 'Ask for a lock inspection'],
      ['Loose frame', 'Keep away', 'Step back and request an urgent inspection'],
    ],
    heating: [
      ['Hot water', 'Bath and kitchen', 'Note which taps had no hot water'],
      ['Heating too', 'Outside display', 'Note the error code on the outside display'],
      ['Gas or alarm', 'Go outside now', 'No switches · Call local emergency services outside'],
    ],
    electric: [
      ['One light', 'Example fixture', 'Stop using the light and leave it in place'],
      ['Power outage', 'Affected rooms', 'Check for notices and inform management'],
      ['Danger signs', 'Keep away', 'Smoke or fire? Evacuate and call emergency services'],
    ],
    fixture: [
      ['Appliance', 'Outer display', 'Note the model and any visible error'],
      ['Furniture or tap', 'Fault location', 'Do not force it · Request an inspection'],
      ['Risk of falling', 'Stand clear', 'Do not try to hold it up · Move away'],
    ],
    pest: [
      ['One room', 'First sighting', 'Note the location and time without touching'],
      ['Several rooms', 'Repeat sightings', 'Report the number of sightings per room'],
      ['Shared areas', 'Hall or entrance', 'Ask if other homes are affected'],
    ],
    unknown: [
      ['First sign', 'One room', 'Note where and when the problem started'],
      ['Recurring issue', 'Several rooms', 'Record the time and frequency in each room'],
      ['Danger zone', 'Leave now', 'In an emergency, call for help from a safe place'],
    ],
  },
  ja: {
    example: '説明図',
    location: '位置の例',
    dims: ['幅', '奥行き', '高さ', '傷み'],
    scope: { patch: '部分補修', wall: '壁一面', room: '部屋全体' },
    wallNote: ['青い枠が施工範囲です', '貼る前に湿気の原因を調査', '壁紙の内側と下地を先に点検'],
    pipes: ['上階の配管', '共用管', '下の階'],
    leak: ['乾いたシミ', '水滴・広がり', '濡れた所を避ける'],
    leakNote: ['調査箇所の例です。原因の特定には現場確認が必要です', '天井の下から離れ、緊急点検を依頼'],
    sinks: ['洗面台', '台所の流し'],
    drains: ['一か所だけ流れが遅い', '複数の詰まり', '汚水の逆流'],
    drainNote: ['目皿の上のごみを確認', '水を止め、共用管の点検を依頼', '汚水に触れず緊急対応を依頼'],
    tile: [
      ['一枚のひび', '寸法と枚数', 'ひびのある範囲を記録'],
      ['続くひび', '目地も確認', '周囲のタイルと下地の点検を依頼'],
      ['タイルの浮き', '接近禁止', '落下や切り傷のおそれ。安全な場所へ'],
    ],
    floor: [
      ['擦り傷', '模様も撮影', '同じ模様の余り材を確認'],
      ['深いへこみ', '足元に注意', 'へこんだ部分を踏まないように注意'],
      ['浮き・水濡れ', '通行を控える', '交換前に漏水や浮きの原因を点検'],
    ],
    silicone: [
      ['継ぎ目のひび', '位置と長さ', '継ぎ目の動きや湿気の確認を依頼'],
      ['継ぎ目の水気', '節水する', '施工前に水の侵入経路を調査'],
      ['黒ずみ', '上塗りしない', '継ぎ目が湿る原因の調査を依頼'],
    ],
    moisture: [
      ['窓の水滴', '時刻と湿度', '換気の状態と結露した時刻を確認'],
      ['濡れた壁', '原因を確認', '表面を覆う前に漏水の有無を点検'],
      ['広がる斑点', 'こすらない', '写真だけでカビと断定せず調査を依頼'],
    ],
    window: [
      ['枠の隙間', '引っかかる所', '無理に開閉せず位置を記録'],
      ['鍵・錠前', '暗証番号は秘密', 'メーカーや管理会社に鍵の点検を依頼'],
      ['枠のぐらつき', '接近禁止', '窓から離れ緊急点検を依頼'],
    ],
    heating: [
      ['お湯の使用箇所', '浴室・台所', 'お湯が出なかった蛇口を記録'],
      ['暖房・給湯', '本体の外部表示', '本体外側のエラーコードを確認'],
      ['ガス臭・警報', 'すぐ屋外へ', 'スイッチを使わず、屋外から現地の緊急窓口へ通報'],
    ],
    electric: [
      ['照明一か所', '器具の例', '使用を止め、照明器具を外さない'],
      ['複数の部屋', '停電の範囲', '停電のお知らせを確認し管理会社に連絡'],
      ['危険な兆候', '設備から離れる', '煙や火があれば避難し、現地の緊急窓口へ通報'],
    ],
    fixture: [
      ['家電製品', '外側の表示', '製品名とエラー表示を記録'],
      ['家具・蛇口', '故障箇所', '無理に動かさず点検を依頼'],
      ['落下のおそれ', '接近禁止', '自分で支えず安全な距離を取る'],
    ],
    pest: [
      ['一つの部屋', '最初の発見場所', '触らずに場所と時刻を記録'],
      ['複数の部屋', '繰り返す場所', '部屋別に見た回数を業者に伝える'],
      ['共用部も', '廊下・入口', '他の住戸でも発生しているか管理会社に確認'],
    ],
    unknown: [
      ['最初の場所', '一か所', '最初に気づいた時刻と場所を記録'],
      ['繰り返し発生', '複数の部屋', '場所ごとに発生時刻と回数を記録'],
      ['危険な範囲', 'すぐ離れる', '緊急時は安全な場所から現地の緊急窓口に連絡'],
    ],
  },
  zh: {
    example: '示意图',
    location: '位置示例',
    dims: ['宽度', '进深', '高度', '破损'],
    scope: { patch: '局部修补', wall: '整面墙', room: '整个房间' },
    wallNote: ['蓝色边框内为施工范围', '修补前先查明受潮原因', '先检查墙纸背面和基层'],
    pipes: ['楼上管道', '公用管', '楼下'],
    leak: ['干水渍', '滴水或扩散', '避开潮湿区域'],
    leakNote: ['检查位置仅供参考，需现场确认原因', '远离下垂的天花板，联系紧急检修'],
    sinks: ['洗手盆', '厨房水槽'],
    drains: ['只有一处排水慢', '多处堵塞', '污水倒灌'],
    drainNote: [
      '查看滤网表面有无杂物',
      '停止用水，请物业检查公用管道',
      '不要接触污水，尽快联系紧急疏通',
    ],
    tile: [
      ['一块瓷砖', '尺寸与数量', '记录开裂瓷砖的范围'],
      ['连续裂缝', '同时检查砖缝', '请师傅检查相邻瓷砖和基层'],
      ['松动瓷砖', '不要靠近', '有坠落或割伤风险，请移至安全处'],
    ],
    floor: [
      ['表面划痕', '拍下周围纹理', '查找同款剩余材料'],
      ['较深的凹坑', '小心脚下', '不要踩到凹陷处'],
      ['翘起或受潮', '减少通行', '更换前先检查漏水与翘起原因'],
    ],
    silicone: [
      ['接缝开裂', '记录长度与位置', '请师傅检查接缝是否松动或受潮'],
      ['接缝有水', '减少用水', '打胶前先排查渗水路径'],
      ['黑色污渍', '不要覆盖', '检查接缝受潮的原因'],
    ],
    moisture: [
      ['窗边水珠', '记录时间和湿度', '查看通风情况，记录结露时间'],
      ['墙面持续潮湿', '查找水源', '覆盖表面前先排查漏水'],
      ['黑点扩散', '不要擦刷', '仅凭照片不能确认霉菌，请联系检查'],
    ],
    window: [
      ['门窗缝隙', '记录卡住的位置', '不要强行开关，记录问题位置'],
      ['门锁', '不要透露密码', '请厂家或物业检查门锁'],
      ['窗框晃动', '不要靠近', '远离窗户并联系紧急检修'],
    ],
    heating: [
      ['用热水处', '浴室与厨房', '记录哪些水龙头不出热水'],
      ['供暖与热水', '机身外部显示', '查看机身外部的故障代码'],
      ['燃气味或警报', '立即撤到室外', '不要操作开关，在室外拨打当地紧急求助电话'],
    ],
    electric: [
      ['一盏灯', '灯具示例', '停止使用，请勿拆卸灯具'],
      ['多个区域', '停电范围', '查看停电通知并告知物业'],
      ['危险迹象', '远离设备', '如有烟火，先撤离再拨打当地紧急求助电话'],
    ],
    fixture: [
      ['家用电器', '外部显示屏', '记录产品名称和故障提示'],
      ['家具或水龙头', '故障位置', '不要强行操作，请人检查'],
      ['坠落风险', '不要靠近', '不要用手扶，保持安全距离'],
    ],
    pest: [
      ['单个房间', '首次发现的位置', '不要触碰，记录地点和时间'],
      ['多个房间', '反复出现的地点', '向除虫人员说明每个房间的发现次数'],
      ['含公共区域', '走廊或出入口', '向物业了解其他住户是否也有同样情况'],
    ],
    unknown: [
      ['首次出现位置', '单个房间', '记录首次发现的时间和地点'],
      ['反复发生', '多个区域', '分别记录各处的发生时间和次数'],
      ['危险区域', '立即离开', '紧急时请在安全处拨打当地紧急求助电话'],
    ],
  },
  es: {
    example: 'Esquema',
    location: 'Ubicación de ejemplo',
    dims: ['Ancho', 'Fondo', 'Alto', 'Daño'],
    scope: { patch: 'Parche', wall: 'Una pared', room: 'Toda la habitación' },
    wallNote: [
      'El borde azul marca la zona',
      'Busca el origen de la humedad antes de tapar',
      'Pide que revisen la base de la pared',
    ],
    pipes: ['Tubería superior', 'Común', 'Piso inferior'],
    leak: ['Mancha seca', 'Goteo o humedad', 'Evita la zona mojada'],
    leakNote: [
      'Posibles puntos · La causa requiere una revisión',
      'Aléjate del techo y pide una revisión urgente',
    ],
    sinks: ['Lavabo', 'Fregadero'],
    drains: ['Un desagüe lento', 'Varios atascos', 'Reflujo de aguas residuales'],
    drainNote: [
      'Busca residuos en la rejilla',
      'No uses agua · Pide revisar la tubería común',
      'Evita el agua residual y pide ayuda urgente',
    ],
    tile: [
      ['Una pieza', 'Tamaño y número', 'Anota hasta dónde llega la grieta'],
      ['Grieta larga', 'Revisa las juntas', 'Pide revisar las piezas cercanas y la base'],
      ['Piezas sueltas', 'No te acerques', 'Riesgo de cortes o caída de piezas · Aléjate'],
    ],
    floor: [
      ['Arañazo', 'Incluye el dibujo', 'Busca material sobrante del mismo diseño'],
      ['Hendidura', 'Cuidado al pasar', 'Evita pisar la zona dañada'],
      ['Suelo elevado', 'Evita pasar', 'Revisa posibles fugas antes de cambiar el suelo'],
    ],
    silicone: [
      ['Junta agrietada', 'Largo y posición', 'Pide revisar el movimiento y la humedad'],
      ['Junta húmeda', 'Usa menos agua', 'Localiza la fuga antes de volver a sellar'],
      ['Manchas', 'No las cubras', 'Investiga el origen de la humedad en la junta'],
    ],
    moisture: [
      ['Vaho', 'Hora y humedad', 'Revisa la ventilación y anota la hora'],
      ['Pared húmeda', 'Busca el origen', 'Descarta fugas antes de cubrir la pared'],
      ['Más manchas', 'No frotes', 'Una foto no confirma el moho · Pide una revisión'],
    ],
    window: [
      ['Hueco', 'Punto de atasco', 'No fuerces el cierre · Anota dónde se atasca'],
      ['Cerradura', 'Protege tu clave', 'Pide una revisión de la cerradura'],
      ['Marco suelto', 'No te acerques', 'Aléjate de la ventana y pide ayuda urgente'],
    ],
    heating: [
      ['Agua caliente', 'Baño y cocina', 'Anota qué grifos no tenían agua caliente'],
      ['Calefacción', 'Pantalla exterior', 'Anota el código de error visible'],
      ['Gas o alarma', 'Sal al exterior', 'No toques interruptores · Llama a emergencias fuera'],
    ],
    electric: [
      ['Una luz', 'Lámpara de ejemplo', 'No la uses ni la desmontes'],
      ['Varias zonas', 'Sin corriente', 'Consulta los avisos e informa al responsable'],
      ['Peligro', 'No te acerques', '¿Humo o fuego? Evacúa y llama a emergencias'],
    ],
    fixture: [
      ['Aparato', 'Pantalla exterior', 'Anota el modelo y el error visible'],
      ['Mueble o grifo', 'Punto dañado', 'No lo fuerces · Solicita una revisión'],
      ['Puede caer', 'Mantén distancia', 'No intentes sujetarlo · Aléjate'],
    ],
    pest: [
      ['Un cuarto', 'Primer hallazgo', 'No toques nada · Anota el lugar y la hora'],
      ['Varios cuartos', 'Se repite', 'Indica cuántas veces los viste en cada lugar'],
      ['Zona común', 'Pasillo o entrada', 'Consulta si afecta a otras viviendas'],
    ],
    unknown: [
      ['Primer aviso', 'Un lugar', 'Anota dónde y cuándo comenzó'],
      ['Se repite', 'Varias zonas', 'Anota horarios y frecuencia por zona'],
      ['Zona de riesgo', 'Sal de inmediato', 'En una emergencia, pide ayuda desde un lugar seguro'],
    ],
  },
  vi: {
    example: 'Sơ đồ minh họa',
    location: 'Vị trí minh họa',
    dims: ['Rộng', 'Sâu', 'Cao', 'Hỏng'],
    scope: { patch: 'Vá cục bộ', wall: 'Một mặt tường', room: 'Cả phòng' },
    wallNote: [
      'Viền xanh chỉ vùng thi công',
      'Tìm nguyên nhân gây ẩm trước khi dán',
      'Kiểm tra lớp nền sau giấy dán trước',
    ],
    pipes: ['Ống tầng trên', 'Ống chung', 'Tầng dưới'],
    leak: ['Vết ố khô', 'Nhỏ giọt hoặc lan', 'Tránh vùng ướt'],
    leakNote: ['Vị trí minh họa · Cần kiểm tra tại chỗ', 'Tránh xa trần võng và gọi hỗ trợ khẩn cấp'],
    sinks: ['Bồn rửa mặt', 'Bồn rửa bếp'],
    drains: ['Một chỗ thoát chậm', 'Nhiều chỗ tắc', 'Nước thải trào ngược'],
    drainNote: [
      'Xem rác trên mặt lưới lọc',
      'Ngừng dùng nước · Yêu cầu kiểm tra ống chung',
      'Tránh nước thải và gọi hỗ trợ khẩn cấp',
    ],
    tile: [
      ['Một viên gạch', 'Cỡ và số lượng', 'Ghi lại phạm vi gạch bị nứt'],
      ['Vết nứt dài', 'Xem cả đường ron', 'Nhờ kiểm tra gạch bên cạnh và lớp nền'],
      ['Gạch bong', 'Tránh xa', 'Gạch có thể rơi hoặc gây đứt tay · Hãy tránh xa'],
    ],
    floor: [
      ['Vết xước', 'Chụp cả vân sàn', 'Tìm vật liệu thừa có cùng hoa văn'],
      ['Vết lõm sâu', 'Chú ý khi đi lại', 'Không giẫm lên phần bị lõm'],
      ['Phồng, ướt', 'Hạn chế đi qua', 'Kiểm tra rò rỉ và chỗ phồng trước khi thay'],
    ],
    silicone: [
      ['Khe nứt', 'Độ dài và vị trí', 'Kiểm tra độ ẩm và độ ổn định của mối nối'],
      ['Khe bị ướt', 'Giảm dùng nước', 'Tìm đường nước thấm trước khi trám keo'],
      ['Vết đen', 'Không phủ lên', 'Nhờ kiểm tra nguyên nhân ẩm ở mối nối'],
    ],
    moisture: [
      ['Đọng sương', 'Giờ và độ ẩm', 'Xem thông gió và ghi lúc đọng sương'],
      ['Tường ẩm', 'Tìm nguồn ẩm', 'Kiểm tra rò rỉ trước khi che bề mặt'],
      ['Đốm lan rộng', 'Không chà', 'Ảnh chưa đủ để kết luận nấm mốc · Cần kiểm tra'],
    ],
    window: [
      ['Khe cửa', 'Ghi lại chỗ kẹt', 'Không cố đóng mở · Ghi vị trí kẹt'],
      ['Khóa cửa', 'Giữ kín mã cửa', 'Nhờ hãng hoặc ban quản lý kiểm tra khóa'],
      ['Khung lỏng', 'Tránh xa', 'Rời xa cửa sổ và yêu cầu kiểm tra khẩn cấp'],
    ],
    heating: [
      ['Nước nóng', 'Nhà tắm và bếp', 'Ghi lại vòi nào không có nước nóng'],
      ['Sưởi và nước', 'Màn hình ngoài', 'Ghi lại mã lỗi hiển thị bên ngoài máy'],
      ['Gas, báo động', 'Ra ngoài ngay', 'Không dùng công tắc · Ra ngoài gọi cứu trợ khẩn cấp'],
    ],
    electric: [
      ['Một đèn', 'Đèn minh họa', 'Ngừng dùng đèn và không tháo ra'],
      ['Nhiều nơi', 'Vùng mất điện', 'Xem thông báo và báo ban quản lý'],
      ['Nguy hiểm', 'Tránh thiết bị', 'Có khói hoặc lửa? Sơ tán rồi gọi hỗ trợ khẩn cấp'],
    ],
    fixture: [
      ['Đồ gia dụng', 'Màn hình ngoài', 'Ghi tên sản phẩm và mã lỗi nhìn thấy'],
      ['Đồ đạc, vòi', 'Vị trí hỏng', 'Không dùng sức · Nhờ kiểm tra'],
      ['Dễ rơi đổ', 'Tránh xa', 'Không tự đỡ · Giữ khoảng cách an toàn'],
    ],
    pest: [
      ['Một phòng', 'Nơi thấy đầu tiên', 'Không chạm vào · Ghi nơi và thời gian'],
      ['Nhiều phòng', 'Nơi hay gặp', 'Báo số lần phát hiện theo từng phòng'],
      ['Khu vực chung', 'Hành lang, cửa', 'Hỏi ban quản lý về các căn hộ khác'],
    ],
    unknown: [
      ['Nơi đầu tiên', 'Một phòng', 'Ghi nơi và thời điểm xảy ra đầu tiên'],
      ['Lặp lại', 'Nhiều nơi', 'Ghi thời gian và số lần theo từng nơi'],
      ['Vùng nguy hiểm', 'Rời đi ngay', 'Nếu khẩn cấp, hãy gọi hỗ trợ từ nơi an toàn'],
    ],
  },
}
