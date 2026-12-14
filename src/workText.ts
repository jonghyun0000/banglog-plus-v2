import { langs, type Lang } from './locale'
export const phrases = {
  house: '우리 집|My home|わが家|我的家|Mi casa|Nhà tôi',
  admin: '관리자|Admin|管理者|管理员|Administración|Quản trị',
  dashboard: '관리자 모드|Admin dashboard|管理画面|管理中心|Panel de administración|Bảng quản trị',
  betaAdmin: '베타 관리자|Beta admin|ベータ管理|测试管理|Administración beta|Quản trị beta',
  liveAdmin: '운영자 로그인|Staff sign-in|運営者ログイン|运营人员登录|Acceso del equipo|Đăng nhập vận hành',
  betaHint:
    '테스트용 공간입니다. 개인정보는 입력하지 마세요. 7일간 변경이 없으면 초기화됩니다.|For testing only. Keep personal details out. Resets after 7 days without changes.|テスト専用です。個人情報は入力しないでください。変更がないと7日後にリセットされます。|仅供测试，请勿填写个人信息。连续7天无更改后重置。|Solo para pruebas. No incluyas datos personales. Se reinicia tras 7 días sin cambios.|Chỉ để thử nghiệm. Không nhập thông tin cá nhân. Đặt lại sau 7 ngày không thay đổi.',
  owner: '입주자|Resident|入居者|住户|Residente|Cư dân',
  manager: '관리사|Manager|管理会社|物业|Gestor|Quản lý',
  tech: '수리 업체|Contractor|業者|维修商|Profesional|Đơn vị sửa chữa',
  login: '관리자 코드|Admin code|管理者コード|管理员代码|Código de acceso|Mã quản trị',
  enter: '로그인|Sign in|ログイン|登录|Entrar|Đăng nhập',
  logout: '로그아웃|Sign out|ログアウト|退出|Salir|Đăng xuất',
  intro:
    '공유된 수리 요청과 검증 결과를 관리합니다.|Manage shared requests and verified repairs.|共有された依頼と確認結果を管理します。|管理共享工单和核实结果。|Gestiona solicitudes compartidas y reparaciones verificadas.|Quản lý yêu cầu đã chia sẻ và kết quả xác nhận.',
  local:
    '이 기기의 개인 기록은 공유되지 않아요.|Private records on this device stay local.|端末上の個人記録は共有されません。|本机私人记录不会共享。|Tus registros locales siguen siendo privados.|Hồ sơ riêng trên thiết bị không được chia sẻ.',
  work: '공동 작업실|Repair room|共有ルーム|协作空间|Sala de reparación|Phòng sửa chữa',
  start: '작업실 만들기|Create room|ルームを作成|创建协作空间|Crear sala|Tạo phòng',
  share:
    '업체 초대 · 견적 받기|Invite pros and get bids|業者を招待・見積依頼|邀请报价|Invitar y pedir ofertas|Mời thợ báo giá',
  city: '도시 이름만 입력|City only|市区町村のみ|仅城市|Solo ciudad|Chỉ nhập thành phố',
  shareHint:
    '아래 내용과 도시, 공종, 통화를 관리자 및 초대받은 사람과 공유합니다. 개인 정보는 빼주세요. 마지막 활동 후 90일간 열람할 수 있어요.|Share the text, city, trade and currency with admins and invitees. Remove private details. Access lasts 90 days after the last update.|下の文・市名・業種・通貨を管理者と招待者に共有。個人情報は削除してください。最終更新後90日間閲覧できます。|以下内容、城市、工种和货币将与管理员和受邀人共享。请删除隐私信息。最后更新后可查看90天。|Se comparte el texto, ciudad, oficio y moneda con administradores e invitados. Quita los datos privados. Acceso durante 90 días tras la última actualización.|Chia sẻ nội dung, thành phố, loại việc và tiền tệ với quản trị và người được mời. Xóa thông tin riêng tư. Truy cập 90 ngày từ lần cập nhật cuối.',
  consent:
    '위 내용을 공유합니다|Share these details|上記を共有する|同意共享以上内容|Compartir estos datos|Chia sẻ thông tin trên',
  stats:
    '검토된 공종·금액을 지역 통계에 포함 (선택)|Include verified trade and cost in local stats (optional)|確認済みの工種・金額を地域統計に含める（任意）|核实后纳入区域价格统计（可选）|Incluir oficio y coste verificados en estadísticas locales (opcional)|Góp chi phí và loại việc đã xác nhận vào thống kê (tùy chọn)',
  demo: '예시 · 통계 제외|Demo · excluded from stats|例・統計対象外|示例 · 不计入统计|Ejemplo · sin estadísticas|Ví dụ · không thống kê',
  open: '견적 접수 중|Collecting bids|見積受付中|报价中|Recibiendo ofertas|Nhận báo giá',
  assigned: '작업 중|In progress|作業中|进行中|En curso|Đang sửa',
  finished: '입주자 확인 대기|Awaiting resident|確認待ち|待住户确认|Por confirmar|Chờ xác nhận',
  closed: '해결 완료|Resolved|完了|已解决|Resuelto|Đã xong',
  amount: '금액|Amount|金額|金额|Importe|Số tiền',
  scope:
    '작업 범위·추가 비용 조건|Scope and extras|作業範囲・追加費用|范围和附加费|Alcance y extras|Phạm vi và phụ phí',
  date: '방문 가능일|Available date|訪問可能日|可上门日期|Disponibilidad|Ngày có thể đến',
  bid: '견적 제출·수정|Send or update bid|見積送信・変更|提交或更新报价|Enviar o editar oferta|Gửi hoặc sửa báo giá',
  bids: '받은 견적|Bids|見積一覧|报价|Ofertas|Báo giá',
  assign: '업체 선정|Choose provider|業者を選択|选择维修商|Elegir profesional|Chọn thợ',
  picked: '선정됨|Selected|選択済み|已选|Elegido|Đã chọn',
  invites: '역할별 초대 링크|Invite by role|役割別リンク|按角色邀请|Invitar por rol|Mời theo vai trò',
  inviteHint:
    '링크를 가진 사람은 해당 권한으로 참여합니다. 업체마다 새 링크를 복사하세요. 작업 배정은 결제나 계약을 진행하지 않아요.|Links grant access. Copy a new link per provider. Assignment does not book or charge.|リンクで権限を付与。業者ごとに別のリンクをコピーしてください。選択で契約・決済はされません。|持链接即可访问。请为每个商家复制专属链接。选择不等于签约或付款。|El enlace da acceso. Copia uno distinto por proveedor. Elegir no implica reserva ni cobro.|Ai có liên kết sẽ có quyền truy cập. Sao chép riêng cho từng thợ. Chọn không có nghĩa đặt hay thanh toán.',
  copy: '링크 복사|Copy link|リンクをコピー|复制链接|Copiar enlace|Sao chép',
  copied: '복사했어요|Copied|コピー済み|已复制|Copiado|Đã sao chép',
  rotate:
    '초대 초기화 · 기존 견적과 대화 삭제|Reset invitations, delete bids and messages|招待リセット・見積と会話を削除|重置邀请并删除报价和聊天|Restablecer enlaces y borrar ofertas y mensajes|Đặt lại lời mời, xóa báo giá và tin nhắn',
  remove: '작업실 삭제|Delete room|ルームを削除|删除协作空间|Eliminar sala|Xóa phòng',
  history:
    '이 기기에서 만든 작업실|Rooms created here|この端末の共有ルーム|本机创建的协作空间|Salas de este dispositivo|Phòng tạo trên máy này',
  forget:
    '이 기기에서 링크 지우기|Forget link on this device|この端末からリンクを削除|清除此设备上的链接|Olvidar enlace local|Xóa liên kết trên máy',
  save: '저장|Save|保存|保存|Guardar|Lưu',
  cause: '현장 확인 원인|Cause found on site|確認した原因|现场原因|Causa confirmada|Nguyên nhân thực tế',
  trade: '실제 공종|Actual trade|実際の工種|实际工种|Oficio real|Loại việc thực tế',
  fix: '처리 내용|Work done|作業内容|处理方式|Trabajo realizado|Việc đã làm',
  total: '최종 지출|Final cost|最終費用|最终费用|Coste final|Chi phí cuối',
  visit: '현장 결과 등록|Log on-site result|現場結果を登録|填写现场结果|Registrar resultado|Ghi kết quả',
  confirm: '해결 확인|Confirm resolution|完了確認|确认解决|Confirmar solución|Xác nhận đã xong',
  reopen: '재점검 요청|Request follow-up|再点検依頼|要求复查|Pedir revisión|Yêu cầu kiểm tra lại',
  messages: '작업 대화|Messages|メッセージ|消息|Mensajes|Tin nhắn',
  send: '보내기|Send|送信|发送|Enviar|Gửi',
  translate: 'AI 번역|AI translation|AI翻訳|AI 翻译|Traducción IA|Dịch AI',
  consentAI:
    '선택한 문구를 번역을 위해 OpenAI에 보낼까요? 금액과 날짜는 원문을 확인하세요.|Send this text to OpenAI to translate? Verify prices and dates against the original.|翻訳用にOpenAIへ送信しますか？金額と日付は原文をご確認ください。|发送至 OpenAI 翻译？请核对原文的金额与日期。|¿Enviar a OpenAI para traducir? Comprueba importes y fechas en el original.|Gửi đoạn này đến OpenAI để dịch? Kiểm tra giá và ngày trên bản gốc.',
  refresh: '새로고침|Refresh|更新|刷新|Actualizar|Làm mới',
  private:
    '링크나 관리자 코드를 확인하세요.|Check your link or admin code.|リンクまたはコードを確認してください。|请检查链接或管理员代码。|Comprueba el enlace o el código.|Kiểm tra liên kết hoặc mã.',
  error:
    '처리하지 못했어요. 입력 내용과 연결을 확인하세요.|Check your entries and connection.|入力と接続を確認してください。|检查输入和网络。|Revisa los datos y la conexión.|Kiểm tra dữ liệu và kết nối.',
  conflict:
    '새 변경 사항이 있어요. 새로고침 후 시도하세요.|Refresh to load recent changes first.|変更があります。更新してください。|有更新，请刷新。|Actualiza antes de continuar.|Đã có thay đổi, hãy tải lại.',
  limit:
    '오늘의 이용 한도 또는 보관 한도에 도달했어요.|Daily or storage limit reached.|利用上限に達しました。|已达使用或存储上限。|Se alcanzó el límite de uso o espacio.|Đã đạt giới hạn sử dụng hoặc lưu trữ.',
  group:
    '건물·설비 그룹 코드 (주소 제외)|Building or system code, no address|建物・設備コード（住所不要）|楼栋或设备代码，不含地址|Código de edificio o sistema, sin dirección|Mã tòa nhà hoặc hệ thống, không địa chỉ',
  related:
    '7일 내 같은 그룹의 유사 신고 · 원인 확인 필요|Similar reports in this group in 7 days · verify cause|同じグループの類似報告（7日間）・原因は要確認|同组7天内类似报告 · 需核实原因|Casos similares en 7 días · verificar causa|Báo cáo tương tự trong 7 ngày · cần kiểm tra',
  count: '전체 작업실|All rooms|全ルーム|所有工单|Todas las salas|Tất cả phòng',
  audit: '현장 대조|Field comparison|現場との比較|现场对照|Comparación|Đối chiếu',
  matched: '공종 일치|Matching trade|工種一致|工种相符|Oficio coincide|Đúng loại việc',
  different: '공종 다름|Different trade|工種相違|工种不同|Oficio diferente|Khác loại việc',
  raw: '최초 분류|First assessment|初回判定|初始判断|Clasificación inicial|Phân loại ban đầu',
  today:
    '오늘 AI 요청 · 한국 시간|AI requests today · KST|本日のAI依頼・韓国時間|今日AI请求 · 韩国时间|Solicitudes IA hoy · KST|Yêu cầu AI hôm nay · KST',
  none: '아직 기록이 없어요.|No records yet.|記録はまだありません。|暂无记录。|No hay registros.|Chưa có hồ sơ.',
  localRates:
    '이 지역에서 실제로 지불한 비용|Local costs paid|近隣の実費|当地实付价格|Precios locales pagados|Chi phí thực tế gần đây',
  few: '같은 지역·공종·범위·통화에서 업체 금액과 결제액, 영수증이 일치하는 단일 작업이 5건 이상 검토되면 표시합니다.|Shown after 5 reviewed single jobs in the same city, trade, scope and currency where invoice, payment and receipt match.|同地域・工種・範囲・通貨で請求・支払・領収額が一致する単独工事を5件以上確認後に表示。|同地区、工种、范围及币种的单项维修经审核满5例，且报价结算金额、实付额与收据一致后显示。|Se necesitan 5 trabajos individuales revisados de la misma ciudad, oficio, alcance y moneda con factura, pago y recibo coincidentes.|Cần 5 việc riêng lẻ đã duyệt cùng thành phố, loại, phạm vi và tiền tệ với số tiền trên hóa đơn, thanh toán và biên lai khớp nhau.',
  median:
    '중앙값 · 중간 50% 범위|Median and middle 50%|中央値・中央50%|中位数和中间50%|Mediana y 50 % central|Trung vị và khoảng 50% giữa',
  check: '조회|Look up|検索|查询|Buscar|Tìm',
  verify:
    '검토 완료 · 지역 통계 반영|Reviewed · include in stats|確認済み・統計に反映|已审核 · 纳入统计|Revisado · incluir en datos|Đã duyệt · tính vào thống kê',
  undo: '검토 취소|Undo review|確認取消|取消审核|Deshacer revisión|Bỏ duyệt',
  keys: '기업 연동 API|Partner API|連携API|合作接口|API de integración|API đối tác',
  generate:
    '키 발급 · 기존 키 교체|Issue key and replace old one|キー発行・既存キー更新|生成并替换密钥|Generar y sustituir clave|Tạo và thay khóa',
  revoke: '키 폐기|Revoke key|キー失効|撤销密钥|Revocar clave|Thu hồi khóa',
  region:
    '먼저 거주 지역을 선택하세요|Select your country first|地域を選択|请先选择地区|Elige tu país|Chọn quốc gia',
  filter:
    '검색 · 공종, 도시, 그룹|Search trade, city or group|工種・市・グループ検索|搜索工种、城市或分组|Buscar oficio, ciudad o grupo|Tìm loại việc, thành phố hoặc nhóm',
}
export function labels(lang: Lang) {
  const index = langs.indexOf(lang)
  return Object.fromEntries(Object.entries(phrases).map(([k, v]) => [k, v.split('|')[index]])) as Record<
    keyof typeof phrases,
    string
  >
}
