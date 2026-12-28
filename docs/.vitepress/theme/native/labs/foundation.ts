// 仅保留理解运算所需的维度。一个位置用一个二维行向量表示。
export const queries = [
  [1, 0],
  [0, 1],
  [1, 1],
]
export const dot = (a: number[], b: number[]) => a.reduce((v, x, i) => v + x * b[i], 0)
export function softmax(scores: number[]) {
  const max = Math.max(...scores)
  const numerators = scores.map((s) => Math.exp(s - max))
  const denominator = numerators.reduce((x, y) => x + y, 0)
  return numerators.map((x) => x / denominator)
}

export function attend(causal: boolean, lastX: number) {
  const values = [
    [2, 0],
    [0, 4],
    [lastX, 4],
  ]
  return queries.map((q, i) => {
    const scores = queries.map((k, j) =>
      causal && j > i ? -Infinity : dot(q, k) / Math.sqrt(q.length),
    )
    const weights = softmax(scores)
    const output = [0, 1].map((axis) =>
      dot(
        weights,
        values.map((v) => v[axis]),
      ),
    )
    return { scores, weights, output }
  })
}

export function binaryStep(p: number, y: number, rate: number) {
  const score = Math.log(p / (1 - p))
  const loss = -(y * Math.log(p) + (1 - y) * Math.log1p(-p))
  const gradient = p - y
  const nextScore = score - rate * gradient
  const next = 1 / (1 + Math.exp(-nextScore))
  return { score, loss, gradient, nextScore, next }
}

// 先缩放 logits，再在降序概率上截取最短前缀，最后映回词表顺序。
export function decode(scores: number[], temperature: number, threshold: number) {
  const best = scores.indexOf(Math.max(...scores))
  const mass =
    temperature === 0
      ? scores.map((_, i) => Number(i === best))
      : softmax(scores.map((s) => s / temperature))
  const order = mass.map((_, i) => i).sort((a, b) => mass[b] - mass[a] || a - b)
  const keep = new Set<number>()
  let sum = 0
  for (const i of order) {
    if (sum + 1e-12 >= threshold && threshold < 1) break
    keep.add(i)
    sum += mass[i]
  }
  return mass.map((p, i) => ({ raw: p, prob: keep.has(i) ? p / sum : 0 }))
}

export function sampleIndex(probs: number[], u: number) {
  let fallback = 0
  for (let i = 0; i < probs.length; i++) {
    if (probs[i] > 0) fallback = i
    u -= probs[i]
    if (u < 0) return i
  }
  return fallback
}

// 人工点阵，固定单元格边界。只研究分辨率损失，不模拟完整 OCR。
export const digits = {
  '0': ['0110', '1001', '1001', '1001', '1001', '0110'],
  '1': ['0010', '0110', '0010', '0010', '0010', '0111'],
  '2': ['1110', '0001', '0110', '1000', '1000', '1111'],
  '3': ['1110', '0001', '0110', '0001', '0001', '1110'],
  '4': ['1001', '1001', '1111', '0001', '0001', '0001'],
  '5': ['1111', '1000', '1110', '0001', '0001', '1110'],
  '6': ['0110', '1000', '1110', '1001', '1001', '0110'],
  '7': ['1111', '0001', '0010', '0100', '0100', '0100'],
  '8': ['0110', '1001', '0110', '1001', '1001', '0110'],
  '9': ['0110', '1001', '1001', '0111', '0001', '0110'],
}
export type Digit = keyof typeof digits
export function raster(digit: Digit, level: number) {
  const pixelWidth = level === 2 ? 4 : level === 1 ? 2 : 1
  const pixelHeight = level === 2 ? 3 : level === 1 ? 2 : 1
  const pixels: number[] = []
  for (let i = 0; i < 6; i += pixelHeight) {
    for (let j = 0; j < 4; j += pixelWidth) {
      let sum = 0
      for (let y = i; y < i + pixelHeight; y++) {
        for (let x = j; x < j + pixelWidth; x++) sum += Number(digits[digit][y][x])
      }
      pixels.push(Number(sum * 2 >= pixelWidth * pixelHeight))
    }
  }
  return { cols: 4 / pixelWidth, rows: 6 / pixelHeight, pixels }
}

export function recognise(digit: Digit, level: number) {
  const target = raster(digit, level)
  const candidates = (Object.keys(digits) as Digit[]).filter(
    (x) => raster(x, level).pixels.join('') === target.pixels.join(''),
  )
  return { ...target, candidates }
}
