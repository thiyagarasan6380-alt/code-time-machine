export const kind = (lines) => (lines < 50 ? 'grass' : lines < 150 ? 'tree' : 'house')

export function buildCity(commits) {
  const snapshots = []
  const peak = {}
  let state = {}
  for (const c of commits) {
    state = { ...state, ...c.changes }
    snapshots.push(state)
    for (const [p, n] of Object.entries(c.changes)) peak[p] = Math.max(peak[p] || 0, n)
  }
  const districts = {}
  Object.keys(peak).filter((p) => peak[p] > 0).sort((a, b) => peak[b] - peak[a]).slice(0, 300)
    .forEach((p) => { (districts[p.slice(0, p.lastIndexOf('/'))] ||= []).push(p) })
  const groups = Object.values(districts)
  const widthOf = (f) => Math.ceil(Math.sqrt(f.length)) * 2.2
  const limit = Math.max(Math.sqrt(groups.reduce((s, f) => s + (widthOf(f) + 2) ** 2, 0)), 12)
  const plots = []
  let x = 0, z = 0, depth = 0, width = 0
  for (const files of groups) {
    const w = widthOf(files), cols = Math.ceil(Math.sqrt(files.length))
    if (x && x + w > limit) { x = 0; z += depth + 2; depth = 0 }
    files.forEach((path, i) => plots.push({ path, x: x + (i % cols) * 2.2, z: z + Math.floor(i / cols) * 2.2 }))
    x += w + 2
    width = Math.max(width, x)
    depth = Math.max(depth, w)
  }
  const size = Math.max(width, z + depth, 1)
  return { commits, snapshots, plots, scale: Math.min(24 / size, 1.3), center: [-width / 2, -(z + depth) / 2] }
}
