import { Locate } from './Locate'
import { asset } from './standalone'
import {
  Camera,
  Plus,
  ChevronRight,
  PenLine,
  X,
  ScanLine,
  CirclePlay,
  Wrench,
  Bug,
  House,
  DoorOpen,
  Droplets,
  Plug,
  Hammer,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { kinds, type Kind } from './guide'
import { guideFor } from './guideLocale'
import { example, entry, type Entry } from './state'
import { useLocale } from './locale'

export function Modal({ children, close, title }: { children: ReactNode; close: () => void; title: string }) {
  const d = useRef<HTMLDialogElement>(null)
  const { closeLabel } = useLocale()
  useEffect(() => {
    const el = d.current!
    el.showModal()
    document.body.style.overflow = 'hidden'
    return () => {
      el.close()
      document.body.style.overflow = ''
    }
  }, [])
  return (
    <dialog
      ref={d}
      onClick={(ev) => {
        if (ev.target === d.current) close()
      }}
      onCancel={(ev) => {
        ev.preventDefault()
        close()
      }}
      aria-label={title}
    >
      <div className="dialogBody">
        <div className="line">
          <h2>{title}</h2>
          <button className="iconButton" aria-label={closeLabel} onClick={close}>
            <X size={23} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  )
}
export const pictures: Kind[] = [
  'wallpaper',
  'leak',
  'drain',
  'moisture',
  'floor',
  'tile',
  'heating',
  'electric',
]
export function Hero({
  tour,
  status,
  photo,
  write,
  open,
  more,
}: {
  tour?: () => void
  status?: ReactNode
  photo: () => void
  write: () => void
  open: (e: Entry) => void
  more: () => void
}) {
  const { lang, t } = useLocale()
  const labels = [
    t('벽지 찢어짐', 'Torn wallpaper', '壁紙の破れ', '墙纸破损', 'Papel rasgado', 'Rách giấy dán'),
    t('천장 물 얼룩', 'Ceiling stain', '天井の染み', '天花板水渍', 'Mancha en el techo', 'Vết ố trên trần'),
    t('배수구 막힘', 'Slow drain', '排水の詰まり', '下水道堵塞', 'Desagüe lento', 'Tắc cống'),
  ]
  const captions = [
    t(
      '부분 보수와 도배 비용 비교',
      'Compare patching and replacement',
      '部分補修と張り替えの比較',
      '比较修补和更换费用',
      'Comparar parche y sustitución',
      'So sánh vá và thay giấy',
    ),
    t(
      '누수 점검부터 건조까지',
      'From inspection to drying',
      '漏水点検から乾燥まで',
      '从排查漏水到干燥',
      'Inspección y secado',
      'Kiểm tra và làm khô',
    ),
    t(
      '막힌 범위에 따른 대처법',
      'Check one or several drains',
      '詰まった範囲別の対処法',
      '根据堵塞范围选择对策',
      'Según los desagües afectados',
      'Xử lý theo vị trí tắc',
    ),
  ]
  const title = t(
    '집에 문제가 생겼나요?\n사진 한 장으로 시작해요',
    'Home repairs start\nwith a photo',
    '住まいの困りごとを\n写真で相談',
    '家里需要维修？\n拍张照片就能开始',
    'Repara tu hogar desde una foto',
    'Chụp ảnh để bắt đầu sửa nhà',
  )
  const items = pictures.slice(0, 3)
  return (
    <div className="start">
      <section className="intro">
        <div className="introText">
          {tour ? (
            <button type="button" className="kicker replayTour" onClick={tour}>
              <CirclePlay size={18} aria-hidden />
              {t(
                '사용법 체험하기',
                'Try the guided demo',
                '使い方を体験',
                '体验使用指南',
                'Probar la demo guiada',
                'Thử bản hướng dẫn',
              )}
            </button>
          ) : (
            <strong className="kicker">
              <ScanLine size={18} />
              {t(
                '우리 집 수리 기록',
                'Your home repair log',
                '住まいの修理記録',
                '家庭维修记录',
                'Historial del hogar',
                'Nhật ký sửa nhà',
              )}
            </strong>
          )}
          <h1>{title}</h1>
          <p>
            {t(
              '지금 할 일과 예상 비용을 확인하고,\n수리 내역과 보증기간을 한곳에 보관하세요.',
              'See what to do and what it could cost. Keep repairs and warranties together.',
              '対処方法と費用を確認し、修理記録と保証期限をまとめて管理。',
              '了解处理方法和预估费用，集中管理维修记录与保修期限。',
              'Consulta los pasos y costes. Guarda reparaciones y garantías en un solo lugar.',
              'Xem cách xử lý và chi phí. Lưu lịch sử sửa chữa và bảo hành.',
            )}
          </p>
        </div>
        <div
          className="modelScene"
          role="group"
          aria-label={t(
            '집 안의 수리 사례',
            'Explore repair examples',
            '住まいの修理事例',
            '查看维修案例',
            'Explorar ejemplos',
            'Xem ví dụ sửa chữa',
          )}
        >
          <img src={asset('/room.webp')} width="1536" height="1024" fetchPriority="high" alt="" />
          {items.map((k, i) => (
            <button
              key={k}
              className={'pin pin-' + k}
              aria-label={labels[i] + ' · ' + captions[i]}
              onClick={() => open(example(k))}
            >
              <span>
                <Plus size={15} strokeWidth={3} />
              </span>
              <b>{labels[i]}</b>
            </button>
          ))}
        </div>
        <div className="startActions">
          <button className="btn" onClick={photo}>
            <Camera size={21} />
            {t(
              '사진으로 확인하기',
              'Check with a photo',
              '写真で確認する',
              '拍照或上传照片',
              'Revisar con una foto',
              'Kiểm tra bằng ảnh',
            )}
          </button>
          <button className="link" onClick={write}>
            <PenLine size={17} />
            {t(
              '글로 설명하기',
              'Describe the issue',
              '文章で説明する',
              '用文字描述',
              'Describir el problema',
              'Mô tả bằng lời',
            )}
          </button>
          <Locate compact />
        </div>
      </section>
      {status}
      <section className="samples">
        <div className="line">
          <h2>
            {t(
              '수리 사례 둘러보기',
              'Explore repair examples',
              '修理事例を見る',
              '浏览维修示例',
              'Ejemplos de reparación',
              'Ví dụ sửa chữa',
            )}
          </h2>
          <button className="link" onClick={more}>
            {t('전체 보기', 'View all', 'すべて見る', '查看全部', 'Ver todos', 'Xem tất cả')}
            <ChevronRight size={15} />
          </button>
        </div>
        <div className="photoRow">
          {items.map((k, i) => (
            <button key={k} onClick={() => open(example(k))}>
              <img src={asset('/images/' + guideFor(k, lang).photo + '.webp')} alt="" />
              <span>
                <b>{labels[i]}</b>
                <small>{captions[i]}</small>
              </span>
              <ChevronRight size={17} />
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
const icons: Partial<Record<Kind, LucideIcon>> = {
  pest: Bug,
  window: DoorOpen,
  fixture: Plug,
  unknown: House,
  silicone: Droplets,
  tile: Hammer,
}
export function Gallery({ onReport }: { onReport: (e: Entry) => void }) {
  const { t, lang } = useLocale()
  return (
    <section className="page">
      <h1>
        {t(
          '어디가 불편하세요?',
          'What’s going wrong?',
          'どこでお困りですか？',
          '哪里出了问题？',
          '¿Qué problema tienes?',
          'Nhà bạn gặp vấn đề gì?',
        )}
      </h1>
      <p className="subtitle">
        {t(
          '사진이 있는 사례는 예시 결과로, 나머지는 질문부터 시작해요.',
          'Photos open sample reports. Other topics start with a question.',
          '写真付きの項目では事例を紹介し、ほかは質問から始めます。',
          '带照片的项目展示示例报告，其他项目从提问开始。',
          'Las fotos abren ejemplos. Los demás temas empiezan con una pregunta.',
          'Mục có ảnh mở hồ sơ mẫu. Các mục khác bắt đầu bằng một câu hỏi.',
        )}
      </p>
      {[...pictures, ...kinds.filter((k) => !pictures.includes(k))].map((k) => {
        const g = guideFor(k, lang),
          Icon = icons[k] || Wrench
        return (
          <button
            key={k}
            className="listItem"
            onClick={() => onReport(g.photo ? example(k) : entry(k, 'manual'))}
          >
            {g.photo ? (
              <img src={asset('/images/' + g.photo + '.webp')} alt="" />
            ) : (
              <span className="iconSquare">
                <Icon size={23} />
              </span>
            )}
            <span>
              <b>{g.name}</b>
              <small>{g.desc}</small>
            </span>
            <ChevronRight size={19} />
          </button>
        )
      })}
    </section>
  )
}
export function Busy({ text }: { text: string }) {
  return (
    <div role="status" className="busy">
      <ScanLine className="spin" size={24} />
      {text}
    </div>
  )
}
