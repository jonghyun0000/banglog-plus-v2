import { resetInsights } from './insights'
import { getSetting, setSetting } from './locale'
import { standalone } from './standalone'
import { Locate } from './Locate'
import { lookupUs, usIndex } from './geo'
import { useEffect, useRef, useMemo, useState } from 'react'
import { Check, Phone } from 'lucide-react'
import { Modal } from './Home'
import { names, langs, useLocale, makeLocale, tag, type Lang } from './locale'
import { regions, emergencyNumber } from './countries'
import { validRegion } from './places'

export function Settings({
  region,
  close,
  apply,
}: {
  region: string
  close: () => void
  apply: (lang: Lang, country: string, region: string) => void
}) {
  const current = useLocale()
  const version = useRef(0)
  useEffect(
    () => () => {
      version.current++
    },
    [],
  )
  const [lang, setLang] = useState(current.lang),
    [country, setCountry] = useState(current.country),
    [district, setDistrict] = useState(region),
    [error, setError] = useState(false),
    [busy, setBusy] = useState(false)
  const { t, settingsLabel } = makeLocale(lang, country, close)
  const options = useMemo(() => {
    const n = new Intl.DisplayNames([tag(lang)], { type: 'region' }),
      collator = new Intl.Collator(tag(lang))
    return Array.from(regions.keys(), (id) => ({ id, name: n.of(id) || id })).sort((a, b) =>
      collator.compare(a.name, b.name),
    )
  }, [lang])
  const choose = t('선택 안 함', 'Not set', '未設定', '暂不选择', 'Sin seleccionar', 'Chưa chọn')
  return (
    <Modal title={settingsLabel} close={close}>
      <form
        className="stack settings"
        lang={tag(lang)}
        onSubmit={async (ev) => {
          ev.preventDefault()
          if (country === 'KR' && district.trim() && !validRegion(district.trim())) return setError(true)
          if (country === 'US' && district.trim() && district !== region) {
            const id = ++version.current
            setBusy(true)
            try {
              const match = lookupUs(district, await usIndex())
              if (id !== version.current) return
              if (match) return apply(lang, country, match.region)
              setError(true)
            } catch {
              setError(true)
            } finally {
              setBusy(false)
            }
            return
          }
          apply(lang, country, district.trim())
        }}
      >
        <div className="languageList">
          {langs.map((id) => (
            <button
              type="button"
              key={id}
              disabled={busy}
              lang={tag(id)}
              aria-pressed={id === lang}
              onClick={() => setLang(id)}
            >
              {names[id]}
              {id === lang && <Check size={17} />}
            </button>
          ))}
        </div>
        {!busy && (
          <Locate
            key={country + district + lang}
            lang={lang}
            onPick={(a) => apply(lang, a.country, a.region)}
          />
        )}
        <label>
          {t(
            '거주 국가 또는 지역',
            'Country or region of residence',
            'お住まいの国・地域',
            '居住国家或地区',
            'País o región de residencia',
            'Quốc gia hoặc khu vực cư trú',
          )}
          <select
            disabled={busy}
            value={country}
            onChange={(ev) => {
              setCountry(ev.target.value)
              setDistrict(ev.target.value === current.country ? region : '')
              setError(false)
            }}
          >
            <option value="">{choose}</option>
            {options.map((o) => (
              <option value={o.id} key={o.id}>
                {o.name}
              </option>
            ))}
          </select>
        </label>
        {country === 'US' && (
          <label>
            {t(
              '도시, 주 또는 ZIP 코드 · 선택',
              'City, state or ZIP code · optional',
              '都市・州またはZIPコード（任意）',
              '城市、州或邮编（可选）',
              'Ciudad y estado o código ZIP · opcional',
              'Thành phố, bang hoặc mã ZIP · tùy chọn',
            )}
            <input
              placeholder="San Jose, CA · 95113"
              maxLength={65}
              value={district}
              disabled={busy}
              onChange={(ev) => {
                setError(false)
                setDistrict(ev.target.value)
              }}
            />
          </label>
        )}
        {country === 'KR' && (
          <label>
            {t(
              '동네 이름 · 선택',
              'District in Korean · optional',
              '地域名（韓国語・任意）',
              '地区名（韩文，可选）',
              'Barrio en coreano · opcional',
              'Khu vực bằng tiếng Hàn · tùy chọn',
            )}
            <input
              value={district}
              onChange={(ev) => {
                setError(false)
                setDistrict(ev.target.value)
              }}
              maxLength={35}
              placeholder="서울 마포구"
            />
          </label>
        )}
        {error && (
          <p role="alert" className="warning">
            {country === 'US'
              ? t(
                  '도시와 주 약자 또는 5자리 ZIP 코드를 확인해 주세요.',
                  'Check your city and state abbreviation or five-digit ZIP.',
                  '都市と州略号か5桁のZIPを確認してください。',
                  '请检查城市和州缩写或五位邮编。',
                  'Revisa ciudad y estado o los cinco dígitos del ZIP.',
                  'Kiểm tra tên thành phố và bang hoặc mã ZIP 5 số.',
                )
              : t(
                  '상세 주소 없이 시·군·구·동을 입력해 주세요.',
                  'Enter only a city or district in Korean.',
                  '市・区名だけを韓国語で入力してください。',
                  '请只用韩文输入城市或区名。',
                  'Escribe solo la ciudad o el barrio en coreano.',
                  'Chỉ nhập tên thành phố hoặc quận bằng tiếng Hàn.',
                )}
          </p>
        )}
        <small>
          {t(
            '근처 도시 기준이에요. 집과 다르면 수정하세요.',
            'Approximate area. Change it if your home is elsewhere.',
            '近くの地域を使用します。自宅と異なる場合は修正してください。',
            '估算附近地区，如与住所不同请修改。',
            'Zona aproximada. Corrígela si tu vivienda está en otra zona.',
            'Khu vực gần đúng. Hãy sửa nếu nhà bạn ở nơi khác.',
          )}{' '}
          ·{' '}
          <a href="https://www.geonames.org/" target="_blank" rel="noreferrer">
            GeoNames
          </a>{' '}
          ·{' '}
          <a href="/area-credits.txt" target="_blank" rel="noreferrer">
            CC BY 4.0
          </a>
        </small>
        <button className="btn" disabled={busy}>
          {t('저장하기', 'Save settings', '設定を保存', '保存设置', 'Guardar ajustes', 'Lưu cài đặt')}
        </button>
      </form>
    </Modal>
  )
}

export function EmergencyContacts({ police = false }: { police?: boolean }) {
  const { country, countryLabel, t } = useLocale()
  const number = emergencyNumber(country, police),
    other = emergencyNumber(country, !police)
  const general = t('긴급 신고', 'Emergency services', '緊急通報', '紧急服务', 'Emergencias', 'Khẩn cấp')
  const fire = t('소방·구조', 'Fire & rescue', '消防・救助', '消防救援', 'Bomberos', 'Cứu hỏa')
  const policeLabel = t('경찰', 'Police', '警察', '报警', 'Policía', 'Công an')
  return (
    <div className="emergencyContact">
      <p>
        {t(
          '위급하다면 안전한 곳에서 현재 위치의 긴급기관에 바로 연락하세요.',
          'In an emergency, call local emergency services from a safe place right away.',
          '緊急時は安全な場所から、今いる地域の緊急窓口にすぐ通報してください。',
          '如有紧急危险，请立即在安全处联系当地紧急服务。',
          'En una emergencia, llama de inmediato a los servicios locales desde un lugar seguro.',
          'Khi khẩn cấp, hãy đến nơi an toàn và gọi ngay dịch vụ khẩn cấp tại nơi bạn đang ở.',
        )}
      </p>
      {number && (
        <>
          <b>{countryLabel}</b>
          <div className="row">
            <a href={'tel:' + number}>
              <Phone size={16} />
              {number === other ? general : police ? policeLabel : fire} {number}
            </a>
            {number !== other && (
              <a href={'tel:' + other}>
                {police ? fire : policeLabel} {other}
              </a>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export function Privacy({ close }: { close: () => void }) {
  const { t, privacyLabel } = useLocale()
  const [off, disable] = useState(() => getSetting('noMetrics') === '1')
  const [failed, fail] = useState(false)
  return (
    <Modal close={close} title={privacyLabel}>
      <div className="stack">
        {!standalone && (
          <>
            <p>
              {t(
                '홈과 체험에서 임시 세션, 첫 표시 언어, 도달 단계와 선택 의견을 30일간 집계합니다. 30분간 사용하지 않으면 새 세션이 됩니다. URL, 사진, 요청문은 통계에 넣지 않습니다. 추적 거부 설정을 지원해요.',
                'For 30 days we count short-lived sessions, initial language, furthest demo step and optional answers. A new session starts after 30 minutes of inactivity. No URLs, photos or repair text enter these metrics. We honor browser opt-outs.',
                '利用集計は一時セッション、最初の言語、到達段階、任意回答のみで30日間です。30分未操作で新規セッションになります。URL・写真・依頼文は集計しません。',
                '统计保留30天，仅包括临时会话、初始语言、演示进度和可选回答。闲置30分钟后会话重置。不收集网址、照片和报修内容。',
                'Durante 30 días contamos sesiones temporales, idioma inicial, avance y opiniones opcionales. La sesión se reinicia tras 30 minutos sin uso. No medimos URL, fotos ni solicitudes.',
                'Thống kê 30 ngày gồm phiên tạm thời, ngôn ngữ đầu tiên, bước dùng thử và câu trả lời tự chọn. Phiên mới sau 30 phút không hoạt động. Không ghi URL, ảnh hay nội dung yêu cầu.',
              )}
            </p>
            <label className="consent">
              <input
                type="checkbox"
                checked={off}
                onChange={(ev) => {
                  const value = ev.target.checked
                  if (!setSetting('noMetrics', value ? '1' : '')) return fail(true)
                  fail(false)
                  resetInsights()
                  disable(value)
                }}
              />
              {t(
                '이 브라우저의 추가 방문·체험 집계 끄기',
                'Opt out of future visit and demo analytics in this browser',
                'このブラウザの今後の集計を停止',
                '关闭此浏览器后续的访问和演示统计',
                'Desactivar futuras estadísticas en este navegador',
                'Tắt thống kê lần truy cập sau trên trình duyệt này',
              )}
            </label>
            {failed && (
              <small role="alert">
                {t(
                  '설정을 저장할 수 없어요.',
                  'Could not save this setting.',
                  '設定を保存できません。',
                  '无法保存设置。',
                  'No se pudo guardar.',
                  'Không lưu được.',
                )}
              </small>
            )}
            <p>
              {t(
                '관리실 QR 접수 시 별도로 동의한 축소 사진은 암호화됩니다. 입주자와 관리 담당자만 볼 수 있고 업체에는 공개되지 않습니다. 마지막 변경 후 일반 90일, 베타 7일이 지나면 접근이 종료되며 다음 저장 시 정리합니다.',
                'Only if you opt in, a smaller photo is encrypted with your QR request for the resident and management. Contractors cannot see it. Access expires after 90 days of inactivity (7 in beta). Expired data is purged on the next write.',
                'QR依頼で別途同意した縮小写真は暗号化し、入居者と管理者のみ閲覧できます。最終更新から90日、ベータでは7日で閲覧終了後、次の保存で削除します。',
                '仅在另行同意后，二维码报修才会保存加密缩略图，仅住户和管理方可见。无更新90天（测试版7天）后停止访问，下次写入时清理。',
                'Con permiso, una foto reducida se cifra para residentes y gestores. Los proveedores no la ven. Caduca tras 90 días sin cambios (7 en beta) y se elimina en la siguiente escritura.',
                'Chỉ khi đồng ý, ảnh thu nhỏ được mã hóa cho cư dân và quản lý. Nhà thầu không xem được. Hết quyền sau 90 ngày không cập nhật (7 ngày bản thử), xóa khi ghi tiếp.',
              )}
            </p>
          </>
        )}
        <p>
          {t(
            '사진은 기기에서 줄이고 위치 등 메타데이터를 제거해요. 동의 후 분석을 시작할 때만 사진과 설명을 OpenAI Astra에 보내요. 방로그 서버에 원본을 저장하지 않아요.',
            'We resize photos and remove metadata on your device. Photos and notes go to OpenAI Astra only when you agree and start analysis. Banglog does not keep originals on its server.',
            '端末で写真を縮小し位置情報などを削除します。同意して分析を始めた時だけ写真と説明をOpenAI Astraに送ります。原本は当社サーバーに保存しません。',
            '照片会在本机缩小并移除位置等元数据。仅在您同意并开始分析后，才会将照片和描述发送给 OpenAI Astra。我们的服务器不保存原件。',
            'Reducimos las fotos y quitamos los metadatos en tu dispositivo. Solo enviamos fotos y texto a OpenAI Astra al aceptar e iniciar el análisis. Banglog no guarda los originales en su servidor.',
            'Ảnh được thu nhỏ và xóa siêu dữ liệu trên thiết bị. Ảnh và mô tả chỉ được gửi tới OpenAI Astra khi bạn đồng ý và bắt đầu phân tích. Máy chủ Banglog không lưu bản gốc.',
          )}
        </p>
        <p>
          {t(
            '업체 검색 시 지역명과 업종을 외부 서비스에 전달해요. 업체에 사진이나 연락처를 자동 전송하지 않아요. 기록과 설정은 이 브라우저에만 남고 직접 삭제할 수 있어요.',
            'Search shares the area and trade with an external provider. Photos and contact details are never sent to contractors automatically. Saved reports and preferences stay in this browser and can be removed.',
            '業者検索では地域名と業種を外部サービスに送信します。写真や連絡先は業者に自動送信しません。記録と設定はこのブラウザ内で削除できます。',
            '搜索时会向第三方提供地区名和工种，不会自动向商家发送照片或联系方式。记录和设置仅保存在本浏览器，可自行删除。',
            'La búsqueda comparte zona y oficio con un servicio externo. No enviamos fotos ni datos a profesionales automáticamente. Los informes y ajustes se guardan solo en este navegador y puedes borrarlos.',
            'Khi tìm thợ, khu vực và ngành nghề được gửi cho dịch vụ bên ngoài. Ảnh và liên hệ không tự động gửi cho thợ. Hồ sơ và cài đặt chỉ lưu trong trình duyệt này và có thể xóa.',
          )}
        </p>
        <p>
          {t(
            '집이 있는 지역이 확인되면 AI가 관련 판례를 자동으로 비교해요. 새 분석에 동의하면 증상 분류와 판례 발췌만 대조하고 사진·메모는 다시 보내지 않아요. 예시와 직접 선택한 증상, 이전 기록은 공개 주제별 판례만 사용해요.',
            'When the property location is known, AI compares cases automatically. With consent, only symptom tags and case excerpts are compared. Photos and notes are never resent. Examples, manual checks and older reports use public topic guides.',
            '地域確認後、AIが関連判例を自動照合します。同意後も症状の分類と判例抜粋だけを使い、写真や説明は再送しません。例・手動確認・以前の記録では公開資料のみを使います。',
            '确认地区后，AI 会自动比对判例。经同意仅比对症状标签和判例摘录，不会再次发送照片和描述。示例、手动选择和旧记录仅用公开主题资料。',
            'La IA compara casos al confirmar la región. Con permiso, solo compara etiquetas y extractos. No reenvía fotos ni texto. Para ejemplos, revisiones manuales e informes antiguos usa guías públicas.',
            'Khi biết khu vực, AI tự đối chiếu vụ việc. Sau khi bạn đồng ý, chỉ nhãn triệu chứng và trích đoạn được so sánh. Không gửi lại ảnh hoặc ghi chú. Ví dụ, kiểm tra thủ công và hồ sơ cũ dùng tài liệu công khai.',
          )}
        </p>
        <p>
          {t(
            '예시 사진은 AI로 만들었어요. 원인과 작업 범위는 현장 확인이 필요해요.',
            'Examples use AI-generated images. Confirm causes and scope on site.',
            '事例の写真はAI生成です。原因と工事範囲は現場で確認してください。',
            '示例图片由 AI 生成。原因及维修范围需现场确认。',
            'Las imágenes de ejemplo se generaron con IA. Confirma la causa y el alcance in situ.',
            'Ảnh mẫu do AI tạo. Cần kiểm tra tại chỗ để xác định nguyên nhân và phạm vi công việc.',
          )}
        </p>
        <p>
          {t(
            '직접 만든 공동 작업실은 예외입니다. 공유를 확인한 문안·지역·공종과 이후 대화·견적·결과는 미국의 비공개 저장소에 암호화해 보관하며 관리자와 초대 링크 소지자가 권한에 따라 봅니다. 마지막 변경 후 90일이 지나면 접근이 종료되고 다음 작업실 변경 때 정리됩니다. 입주자는 작업실에서 직접 삭제할 수 있어요. 견적서와 번역할 문구는 동의 후 OpenAI로 보냅니다.',
            'Shared rooms are separate. Approved briefs, area, trade, chat, bids and results are encrypted in private US storage. Admins and invitees have role-based access. Access ends after 90 days without updates and records are purged on the next room write. Residents can delete a room. Estimates and translations go to OpenAI with consent.',
            '共有ルームは別です。依頼・地域・業種・会話・見積・結果は米国の非公開領域に暗号化保存。管理者と招待者は権限に応じて閲覧できます。最終更新90日後に閲覧を停止し、次の書き込み時に削除。入居者も削除可能です。見積書と翻訳文は同意後OpenAIへ送信します。',
            '共享空间另行处理。请求、地区、工种、聊天、报价和结果在美国私有存储中加密保存。管理员和邀请对象按权限访问。90天未更新将停止访问，在下次写入时清除。住户可删除空间。报价单和翻译文本经同意后发送至OpenAI。',
            'Las salas guardan cifrados en EE. UU. los textos, zona, oficio, chat, ofertas y resultados. Acceso por rol para administración e invitados durante 90 días sin cambios. Se eliminan en la próxima escritura. El residente puede borrar la sala. Las cotizaciones y traducciones se envían a OpenAI con permiso.',
            'Phòng chung mã hóa yêu cầu, khu vực, loại việc, tin nhắn, báo giá và kết quả tại Mỹ. Quản trị và khách mời xem theo quyền. Dừng truy cập sau 90 ngày không đổi, xóa khi ghi tiếp. Cư dân có thể xóa phòng. Báo giá và nội dung dịch gửi OpenAI khi đồng ý.',
          )}
        </p>
        <p>
          {t(
            '관리실 QR에는 임의의 연결 키가 들어 있어요. QR을 가진 사람은 건물과 호실, 등록된 자재를 확인하고 접수할 수 있어요. 세대 정보는 관리자가 QR을 해제할 때까지 보관합니다. 기기 연결을 해제해도 기존 기록은 남습니다. 공유한 접수 내역, 결제액 대조와 재발 응답은 작업실 보관 기간을 따릅니다. 보증서와 영수증은 동의 후 원본 파일 전체 또는 처리한 사진을 OpenAI에 보냅니다.',
            'The QR grants access to unit details, materials and requests until revoked by the administrator. Disconnecting keeps device records. Shared reports, payment checks and follow-ups use the room retention period. If approved, the entire PDF or processed image goes to OpenAI.',
            'QR保持者は管理者による解除まで住戸・資材の確認と受付ができます。接続解除後も端末の記録は残ります。共有内容・支払確認・再発回答はルームと同じ保存期間です。同意後PDF全体または処理した写真をOpenAIに送信します。',
            '持有二维码者可查看房号和材料并报修，直至管理员停用。断开后本机记录保留。报修、金额和回访按协作空间期限保存。同意后将完整PDF或处理过的图片发送至OpenAI。',
            'El QR da acceso a vivienda, materiales y avisos hasta que se revoque. Al desconectar se conservan registros locales. Avisos, importes y seguimiento tienen el plazo de la sala. Con permiso se envía a OpenAI el PDF entero o la imagen procesada.',
            'Mã QR cho phép xem căn hộ, vật tư và gửi yêu cầu đến khi quản trị viên thu hồi. Ngắt kết nối vẫn giữ hồ sơ trên máy. Yêu cầu, số tiền và phản hồi được giữ theo thời hạn phòng. Khi đồng ý, toàn bộ PDF hoặc ảnh đã xử lý được gửi tới OpenAI.',
          )}
        </p>
        <a href="https://platform.openai.com/docs/guides/your-data" target="_blank" rel="noreferrer">
          {t(
            'OpenAI 데이터 처리 안내',
            'OpenAI data policy',
            'OpenAIのデータ処理',
            'OpenAI 数据处理',
            'Tratamiento de datos de OpenAI',
            'Xử lý dữ liệu của OpenAI',
          )}{' '}
          ↗
        </a>
      </div>
    </Modal>
  )
}
