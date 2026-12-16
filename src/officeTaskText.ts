import { translator, type Lang, type Words } from './locale'
import type { OfficeTask } from './workModel'

const tasks: Record<NonNullable<OfficeTask>, Words> = {
  requote: [
    '견적 변경 · 재승인 필요',
    'Quote changed · Review again',
    '見積変更・再承認が必要',
    '报价已变，需要重新审批',
    'Presupuesto nuevo · Revisar',
    'Báo giá thay đổi · Duyệt lại',
  ],
  owner: [
    '집주인 답변 대기',
    'Waiting for owner',
    '貸主の回答待ち',
    '等待业主回复',
    'Esperando al propietario',
    'Đang chờ chủ nhà',
  ],
  hold: [
    '승인 거절 · 배정 보류',
    'Owner declined · On hold',
    '承認拒否・手配保留',
    '审批拒绝，暂缓派单',
    'Rechazada · En espera',
    'Chủ nhà từ chối · Tạm dừng',
  ],
  bids: ['업체 견적 확인', 'Review bids', '見積を確認', '核对报价', 'Revisar ofertas', 'Xem báo giá'],
  missing: [
    '빠진 정보 확인',
    'Check missing detail',
    '不足情報を確認',
    '核对遗漏信息',
    'Revisar dato faltante',
    'Kiểm tra thông tin thiếu',
  ],
  change: [
    '방문 일정 변경 요청',
    'Reschedule requested',
    '訪問日時の変更希望',
    '申请改期',
    'Cambio solicitado',
    'Yêu cầu đổi lịch',
  ],
  waiting: [
    '세입자 일정 확인 대기',
    'Waiting for visit confirmation',
    '訪問日時の確認待ち',
    '等待确认时间',
    'Esperando confirmación de visita',
    'Chờ xác nhận lịch',
  ],
  booked: [
    '방문 일정 확인 완료',
    'Visit confirmed',
    '訪問日時確認済み',
    '时间已确认',
    'Visita confirmada',
    'Đã xác nhận lịch',
  ],
  invoice: [
    '청구서 검토',
    'Review invoice',
    '請求書を確認',
    '审核账单',
    'Revisar factura',
    'Kiểm tra hóa đơn',
  ],
  correction: [
    '수정 청구서 확인',
    'Check revised invoice',
    '修正後の請求書を確認',
    '核对修正账单',
    'Revisar factura corregida',
    'Kiểm tra hóa đơn đã sửa',
  ],
  resident: [
    '세입자 해결 확인 대기',
    'Waiting for resident review',
    '入居者の完了確認待ち',
    '等待住户确认结果',
    'Esperando revisión del residente',
    'Chờ cư dân kiểm tra',
  ],
}
export function taskText(task: OfficeTask, lang: Lang) {
  return task ? translator(lang)(...tasks[task]) : undefined
}
