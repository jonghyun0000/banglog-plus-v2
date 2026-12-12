import sharp from 'sharp'

// Conservative signal checks only. A passing photo is not proof of damage.
// Downsample before testing detail so sensor noise doesn't dominate the score.
export async function checkQuality(bytes: Buffer) {
  const {
    data,
    info: { width: w, height: h },
  } = await sharp(bytes)
    .resize({ width: 384, height: 384, fit: 'inside', withoutEnlargement: true })
    .greyscale()
    .raw()
    .toBuffer({ resolveWithObject: true })
  let sum = 0,
    sumSq = 0,
    edge = 0
  for (let i = 0; i < data.length; i++) {
    const v = data[i]
    sum += v
    sumSq += v * v
    if (i < w || i >= data.length - w || i % w === 0 || i % w === w - 1) continue
    const laplace = 4 * v - data[i - 1] - data[i + 1] - data[i - w] - data[i + w]
    edge += laplace * laplace
  }
  const mean = sum / data.length
  const contrast = Math.sqrt(Math.max(0, sumSq / data.length - mean * mean))
  const detail = edge / ((w - 2) * (h - 2))
  if (mean < 14 || mean > 247) return '사진이 너무 어둡거나 밝아요. 밝기가 고른 곳에서 촬영해 주세요.'
  if (contrast < 3)
    return '사진의 명암 차이가 너무 작아요. 손상 부위와 주변이 함께 보이는 사진을 선택해 주세요.'
  if (detail < 3) return '윤곽이 흐려요. 초점을 맞추고 손상 부위와 주변을 함께 찍어 주세요.'
  return null
}
