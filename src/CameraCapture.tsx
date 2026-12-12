import { Camera, ImagePlus } from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Modal } from './Home'
import { useLocale } from './locale'

type CameraProps = {
  close: () => void
  onFile: (file: File) => void
  pick: () => void
}

export function CameraCapture({ close, onFile, pick }: CameraProps) {
  const video = useRef<HTMLVideoElement>(null)
  const session = useRef<{ stream?: MediaStream } | null>(null)
  const [phase, setPhase] = useState<'starting' | 'ready' | 'saving'>('starting')
  const { t, photoLabel, uploadLabel } = useLocale()
  const messages = {
    unsupported: t(
      '이 브라우저에서는 카메라를 열 수 없어요. 저장된 사진을 선택해 주세요.',
      'This browser can’t open the camera. Choose a saved photo.',
      'このブラウザではカメラを開けません。保存した写真を選んでください。',
      '此浏览器无法打开相机，请选择已保存的照片。',
      'Este navegador no puede abrir la cámara. Elige una foto guardada.',
      'Trình duyệt này không mở được camera. Hãy chọn ảnh đã lưu.',
    ),
    ended: t(
      '카메라 연결이 끊어졌어요. 사진 파일을 선택하거나 촬영 창을 다시 열어 주세요.',
      'The camera disconnected. Choose a photo or reopen the camera.',
      'カメラの接続が切れました。写真を選ぶか、カメラを開き直してください。',
      '相机连接已断开，请选择照片或重新打开相机。',
      'La cámara se desconectó. Elige una foto o vuelve a abrir la cámara.',
      'Camera đã ngắt kết nối. Hãy chọn ảnh hoặc mở lại camera.',
    ),
    blocked: t(
      '카메라 권한이 꺼져 있어요. 브라우저에서 권한을 허용하거나 저장된 사진을 선택해 주세요.',
      'Camera access is blocked. Allow it in your browser or choose a saved photo.',
      'カメラへのアクセスが許可されていません。ブラウザで許可するか、保存した写真を選んでください。',
      '相机权限已关闭。请在浏览器中允许访问相机，或选择已保存的照片。',
      'La cámara está bloqueada. Permite el acceso en el navegador o elige una foto guardada.',
      'Quyền dùng camera đang bị chặn. Hãy cho phép trong trình duyệt hoặc chọn ảnh đã lưu.',
    ),
    unavailable: t(
      '카메라를 사용할 수 없어요. 연결 상태를 확인하거나 저장된 사진을 선택해 주세요.',
      'The camera isn’t available. Check the connection or choose a saved photo.',
      'カメラを使用できません。接続を確認するか、保存した写真を選んでください。',
      '相机暂时无法使用。请检查连接或选择已保存的照片。',
      'La cámara no está disponible. Revisa la conexión o elige una foto guardada.',
      'Không dùng được camera. Hãy kiểm tra kết nối hoặc chọn ảnh đã lưu.',
    ),
    capture: t(
      '사진을 만들지 못했어요. 저장된 사진을 선택하거나 촬영 창을 다시 열어 주세요.',
      'Couldn’t capture the photo. Choose a saved photo or reopen the camera.',
      '撮影できませんでした。保存した写真を選ぶか、カメラを開き直してください。',
      '拍照失败，请选择已保存的照片或重新打开相机。',
      'No se pudo tomar la foto. Elige una guardada o vuelve a abrir la cámara.',
      'Không chụp được ảnh. Hãy chọn ảnh đã lưu hoặc mở lại camera.',
    ),
  }
  const [error, setError] = useState<keyof typeof messages>()

  const stop = useCallback(() => {
    const active = session.current
    session.current = null
    active?.stream?.getTracks().forEach((track) => track.stop())
    if (video.current) video.current.srcObject = null
  }, [])

  useEffect(() => {
    const current: { stream?: MediaStream } = {}
    session.current = current

    function fail(message: keyof typeof messages) {
      if (session.current !== current) return
      stop()
      setError(message)
    }
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        fail('unsupported')
        return
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1920 },
            height: { ideal: 1080 },
          },
          audio: false,
        })
        // Permission can arrive after the user closed the dialog or chose a file.
        if (session.current !== current || !video.current) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        current.stream = stream
        stream
          .getVideoTracks()
          .forEach((track) => track.addEventListener('ended', () => fail('ended'), { once: true }))
        video.current.srcObject = stream
        await video.current.play()
        if (session.current === current) setPhase('ready')
      } catch (err) {
        fail(err instanceof DOMException && err.name === 'NotAllowedError' ? 'blocked' : 'unavailable')
      }
    }
    void start()
    return stop
  }, [stop])

  function capture() {
    const player = video.current
    const current = session.current
    if (phase !== 'ready' || !player || !current) return
    function failed() {
      stop()
      setError('capture')
    }
    try {
      const canvas = document.createElement('canvas')
      canvas.width = player.videoWidth
      canvas.height = player.videoHeight
      const context = canvas.getContext('2d')
      if (!context || !canvas.width || !canvas.height || player.readyState < 2) return failed()
      context.drawImage(player, 0, 0)
      setPhase('saving')
      canvas.toBlob(
        (blob) => {
          if (session.current !== current) return
          if (!blob) return failed()
          stop()
          onFile(new File([blob], 'banglog-' + Date.now() + '.jpg', { type: 'image/jpeg' }))
        },
        'image/jpeg',
        0.94,
      )
    } catch {
      failed()
    }
  }

  return (
    <Modal
      title={photoLabel}
      close={() => {
        stop()
        close()
      }}
    >
      <div className="stack">
        {error ? (
          <p role="alert">{messages[error]}</p>
        ) : (
          <>
            <video
              ref={video}
              muted
              autoPlay
              playsInline
              aria-label={t(
                '카메라 미리보기',
                'Camera preview',
                'カメラのプレビュー',
                '相机预览',
                'Vista previa de la cámara',
                'Xem trước camera',
              )}
              style={{
                width: '100%',
                height: 'clamp(130px, 43dvh, 340px)',
                objectFit: 'contain',
                background: '#101927',
                borderRadius: 13,
              }}
            />
            <p role="status">
              {phase === 'starting'
                ? t(
                    '카메라 접근을 허용하면 미리보기가 시작돼요.',
                    'Allow camera access to see the preview.',
                    'カメラへのアクセスを許可するとプレビューが始まります。',
                    '允许访问相机后即可预览。',
                    'Permite el acceso a la cámara para ver la vista previa.',
                    'Cho phép dùng camera để xem trước.',
                  )
                : phase === 'saving'
                  ? t(
                      '촬영한 사진을 준비하고 있어요.',
                      'Preparing your photo…',
                      '写真を準備しています。',
                      '正在处理照片。',
                      'Preparando tu foto…',
                      'Đang xử lý ảnh…',
                    )
                  : t(
                      '문제 부위와 주변이 함께 보이게 찍어 주세요. 얼굴과 주소는 화면에서 빼 주세요.',
                      'Include the problem area and its surroundings. Keep faces and addresses out of the frame.',
                      '問題の箇所と周囲を一緒に写してください。顔や住所は写さないでください。',
                      '请拍下问题部位及周围环境，避开人脸和地址信息。',
                      'Incluye la zona afectada y su entorno. Deja fuera del encuadre las caras y direcciones.',
                      'Chụp cả chỗ có vấn đề và khu vực xung quanh. Tránh để lộ khuôn mặt và địa chỉ.',
                    )}
            </p>
            <button type="button" className="btn" disabled={phase !== 'ready'} onClick={capture}>
              <Camera size={20} />
              {t('촬영하기', 'Capture', '撮影する', '拍摄', 'Capturar', 'Chụp')}
            </button>
          </>
        )}
        <button
          type="button"
          className={error ? 'btn secondary' : 'link'}
          onClick={() => {
            stop()
            pick()
          }}
        >
          <ImagePlus size={18} />
          {uploadLabel}
        </button>
      </div>
    </Modal>
  )
}
