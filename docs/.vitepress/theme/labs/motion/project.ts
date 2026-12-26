/** Centre-ray projection in Almost's base.metal. p is measured in frame widths. */
export function tailProjection(read: (index: number) => number) {
  if (!read(63)) return
  const dx = read(4) - read(0),
    dy = read(5) - read(1),
    dz = read(6) - read(2)
  const length = Math.hypot(dx, dy, dz),
    flat = Math.hypot(dx, dz)
  if (!length || !flat) return
  const fx = dx / length,
    fy = dy / length,
    fz = dz / length
  const rx = -dz / flat,
    rz = dx / flat
  const ux = -rz * fy,
    uy = rz * fx - rx * fz,
    uz = rx * fy
  const x = read(60) - read(0),
    y = read(61) - read(1),
    z = read(62) - read(2)
  const distance = x * fx + y * fy + z * fz
  if (distance <= 0) return
  const scale = read(3) / distance
  const u = (x * rx + z * rz) * scale,
    v = (x * ux + y * uy + z * uz) * scale
  const c = Math.cos(read(7)),
    s = Math.sin(read(7))
  const left = 0.5 + u * c + v * s
  const top = 0.5 - ((v * c - u * s) * 16) / 9
  return { left, top, inside: left >= 0 && left <= 1 && top >= 0 && top <= 1 }
}
