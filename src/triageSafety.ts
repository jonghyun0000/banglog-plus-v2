import type { Emergency } from './diagnosis'
import type { Phrases } from './triageAdvice'

// Never select a local telephone number from the language of a report.
export const emergencyText = {
  gas_smoke: [
    'Possible gas leak or fire|Local emergency services|Are you outside and safe?|Do not use switches, flames or look for the source.|Evacuate by a safe route. Avoid elevators.|Call local emergency services from safety and wait for clearance before returning.',
    'ガス漏れや火災の恐れ|現地の緊急通報先|屋外の安全な場所にいますか？|スイッチや火を使わず、原因を探しに行かないでください。|エレベーターを避け、安全な経路で避難してください。|安全な場所から現地の緊急窓口に通報し、許可が出るまで戻らないでください。',
    '可能存在燃气泄漏或火灾|当地紧急救援机构|您已到室外安全地带吗？|不要操作电器开关、使用明火或寻找源头。|沿安全路线撤离，不要乘电梯。|在安全处联系当地紧急救援机构，获准后再返回。',
    'Posible fuga de gas o incendio|Emergencias locales|¿Estás fuera y a salvo?|No acciones interruptores, no uses fuego ni busques el origen.|Evacúa por una vía segura sin usar el ascensor.|Llama a emergencias desde un lugar seguro y espera autorización para volver.',
    'Có thể rò khí gas hoặc cháy|Cứu hộ khẩn cấp địa phương|Bạn đã ra ngoài an toàn chưa?|Không bật tắt công tắc, dùng lửa hoặc tìm nguồn rò.|Rời khỏi theo lối an toàn, không đi thang máy.|Gọi cứu hộ địa phương từ nơi an toàn và chỉ trở lại khi được phép.',
  ],
  electrical: [
    'Risk of electric shock or fire|Emergency electrical service|Are you clear of water and electrical equipment?|Do not touch wet surfaces, plugs, wiring or breakers.|Move away and keep others clear.|If you see smoke or sparks, or someone has had a shock, call local emergency services. Request an urgent electrical inspection.',
    '感電・火災の恐れ|緊急電気点検|濡れた場所や電気設備から離れていますか？|濡れた床、プラグ、配線、ブレーカーに触れないでください。|周囲の人と安全な場所へ移動してください。|煙や火花、感電があれば現地の緊急窓口に通報し、電気設備の緊急点検を依頼してください。',
    '触电或火灾风险|紧急电气检修|您已远离积水和电气设备吗？|不要接触湿地面、插头、电线或断路器。|撤至安全处，避免他人靠近。|如有冒烟、火花或人员触电，请立即联系当地紧急救援机构并安排紧急电气检修。',
    'Riesgo de descarga o incendio|Servicio eléctrico urgente|¿Estás lejos del agua y del equipo eléctrico?|No toques superficies húmedas, enchufes, cables ni el cuadro eléctrico.|Aléjate y mantén a otras personas a distancia.|Si hay humo, chispas o descargas, llama a emergencias locales. Solicita una revisión eléctrica urgente.',
    'Nguy cơ điện giật hoặc cháy|Kiểm tra điện khẩn cấp|Bạn đã tránh xa chỗ ướt và thiết bị điện chưa?|Không chạm sàn ướt, phích cắm, dây điện hay cầu dao.|Di chuyển ra xa và ngăn người khác lại gần.|Nếu có khói, tia lửa hoặc người bị điện giật, gọi cứu hộ địa phương. Yêu cầu kiểm tra điện khẩn cấp.',
  ],
  falling: [
    'Falling material or collapse risk|Building safety inspector|Have you cleared the affected area?|Stay away from loose walls and sagging ceilings.|Move everyone to safety.|If anything is collapsing or someone is hurt, contact local emergency services. Notify management.',
    '落下・倒壊の恐れ|建物安全点検|危険な場所から離れましたか？|緩んだ壁や垂れ下がった天井に近づかないでください。|周囲の人と安全な場所へ移動してください。|倒壊中や負傷者がいる場合は現地の緊急窓口に通報し、管理会社に知らせてください。',
    '坠物或坍塌风险|建筑安全检查人员|您已离开危险区域吗？|不要靠近松动的墙面或下垂的天花板。|让所有人撤到安全处。|若正在坍塌或有人受伤，请联系当地紧急救援机构并通知物业。',
    'Riesgo de caída de materiales o derrumbe|Inspección de edificios|¿Has salido de la zona de riesgo?|Evita paredes sueltas y techos hundidos.|Lleva a todos a un lugar seguro.|Si hay derrumbe o heridos, llama a emergencias locales. Avisa a la administración.',
    'Nguy cơ rơi vật liệu hoặc sập|Kiểm định an toàn công trình|Bạn đã ra khỏi vùng nguy hiểm chưa?|Tránh xa tường lỏng và trần võng.|Đưa mọi người đến nơi an toàn.|Nếu đang sập hoặc có người bị thương, gọi cứu hộ địa phương. Báo ban quản lý.',
  ],
  flood: [
    'Rising floodwater|Local rescue services|Have you moved away from rising water?|Stay out of the water and do not touch electrical equipment.|Move to safe higher ground without using elevators.|Call local rescue services and inform management.',
    '浸水の危険|現地の救助機関|水が増えている場所から離れましたか？|水に入らず、電気設備に触れないでください。|エレベーターを使わず、安全な高い場所へ避難してください。|現地の救助機関と管理会社に連絡してください。',
    '积水正在上涨|当地救援机构|您已离开水位上涨处吗？|不要涉水或触碰电气设备。|避开电梯，转移至安全高处。|联系当地救援机构并通知物业。',
    'Riesgo de inundación|Rescate local|¿Estás lejos del agua que sube?|No entres al agua ni toques equipos eléctricos.|Busca un lugar alto y seguro sin usar ascensores.|Llama a rescate local y avisa a la administración.',
    'Nước đang dâng|Cứu hộ địa phương|Bạn đã tránh xa chỗ nước dâng chưa?|Không lội nước hoặc chạm thiết bị điện.|Đến nơi cao an toàn, không dùng thang máy.|Gọi cứu hộ địa phương và báo ban quản lý.',
  ],
  trapped: [
    'Someone may be trapped|Local rescue services|Can you report where you are and who is trapped?|Call local rescue services and give the location and number of people.|Do not force the door or climb out of a window.|Follow rescue instructions and notify management.',
    '閉じ込めの恐れ|現地の救助機関|場所と閉じ込められた人の状況を伝えられますか？|現地の救助機関に場所と人数を伝えてください。|ドアを壊したり窓から出たりしないでください。|救助の指示に従い、管理会社にも連絡してください。',
    '可能有人被困|当地救援机构|能说明所在位置和被困人员情况吗？|联系当地救援机构，说明位置和人数。|不要强行破门或翻窗。|遵从救援指示并通知物业。',
    'Posible encierro|Rescate local|¿Puedes indicar dónde estás y quién está atrapado?|Llama a rescate local e indica la ubicación y cuántas personas hay.|No fuerces la puerta ni salgas por la ventana.|Sigue las instrucciones de rescate y avisa a la administración.',
    'Có người bị mắc kẹt|Cứu hộ địa phương|Bạn có thể cho biết vị trí và ai bị mắc kẹt không?|Gọi cứu hộ địa phương, báo vị trí và số người.|Không cố phá cửa hay trèo qua cửa sổ.|Làm theo hướng dẫn cứu hộ và báo ban quản lý.',
  ],
  intrusion: [
    'Possible break-in|Local police|Are you safely away from the person?|Do not approach or confront anyone.|Contact local police immediately from safety.|Follow police instructions before documenting or repairing damage.',
    '侵入の恐れ|現地の警察|相手から離れた安全な場所にいますか？|近づいたり相手と対峙したりしないでください。|安全な場所からすぐ現地の警察に通報してください。|撮影や修理より警察の指示を優先してください。',
    '可能有人闯入|当地警方|您已远离对方并确保安全吗？|不要靠近或对峙。|从安全处立即联系当地警方。|先遵从警方指示，再考虑记录或维修。',
    'Posible intrusión|Policía local|¿Estás a salvo y lejos de esa persona?|No te acerques ni te enfrentes a nadie.|Contacta de inmediato con la policía local desde un lugar seguro.|Sigue las instrucciones policiales antes de documentar o reparar daños.',
    'Nghi có người đột nhập|Cảnh sát địa phương|Bạn đã ở nơi an toàn cách xa người đó chưa?|Không lại gần hoặc đối đầu.|Từ nơi an toàn, liên hệ ngay với cảnh sát địa phương.|Làm theo hướng dẫn của cảnh sát trước khi ghi lại hoặc sửa chữa.',
  ],
  unknown: [
    'Prioritise safety|Local emergency services|Are you safe now?|Move away from the hazard.|Do not return to take a photo or attempt repairs.|If there is immediate danger, contact local emergency services.',
    '安全を最優先に|現地の緊急通報先|今は安全な場所にいますか？|危険な場所から離れてください。|撮影や修理のために戻らないでください。|緊急の場合は現地の緊急窓口に通報してください。',
    '安全优先|当地紧急救援机构|您现在安全吗？|离开危险区域。|不要返回拍照或维修。|如有紧急危险，请联系当地紧急救援机构。',
    'Prioriza tu seguridad|Emergencias locales|¿Estás a salvo?|Aléjate del peligro.|No vuelvas para tomar fotos ni hacer reparaciones.|Si hay peligro inmediato, llama a emergencias locales.',
    'Ưu tiên an toàn|Cứu hộ địa phương|Bạn đã an toàn chưa?|Rời khỏi nơi nguy hiểm.|Không quay lại để chụp ảnh hoặc sửa chữa.|Nếu có nguy hiểm tức thời, hãy gọi cứu hộ địa phương.',
  ],
} as const satisfies Record<Exclude<Emergency, 'none'> | 'unknown', Phrases>

const instantKorean = {
  gas_smoke: [
    '불이나 가스가 의심돼요',
    '스위치나 불을 사용하지 말고 원인을 찾으러 가지 마세요. 안전한 경로로 건물 밖에 대피하세요.',
  ],
  electrical: [
    '감전이나 화재 위험이 있어요',
    '물기와 전기 설비에서 떨어지세요. 플러그나 차단기를 만지지 마세요. 안전한 곳에서 긴급 전기 점검을 요청하세요.',
  ],
  falling: [
    '낙하 또는 붕괴 위험이 있어요',
    '처진 천장이나 불안정한 벽에서 떨어져 안전한 곳으로 이동하세요.',
  ],
  flood: [
    '물이 차오르는 곳을 피하세요',
    '물에 들어가거나 전기 설비를 조작하지 마세요. 승강기를 피하고 안전한 높은 곳으로 대피하세요.',
  ],
  trapped: [
    '먼저 구조를 요청하세요',
    '안전한 곳에서 위치와 갇힌 인원을 구조기관에 알려 주세요. 문을 무리하게 뜯거나 창밖으로 나가지 마세요.',
  ],
  intrusion: ['침입이 의심돼요', '직접 확인하러 가거나 맞서지 마세요. 안전한 곳에서 경찰에 신고하세요.'],
} as const

export function instantWarning(id: Exclude<Emergency, 'none'>, lang: import('./locale').Lang) {
  if (lang === 'ko') return instantKorean[id]
  const [title, , , first, second] =
    emergencyText[id][{ en: 0, ja: 1, zh: 2, es: 3, vi: 4 }[lang]].split('|')
  return [title, first + ' ' + second] as const
}
