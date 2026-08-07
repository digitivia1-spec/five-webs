/** Three plan types stacked into one building. Coordinates are metres from the
 *  core, which is why every plan shares the same notch at the top left. */
export type Plan = {
  key: string
  name: string
  outline: [number, number][]
  /** SVG path in a 0..200 box, drawn under the thumb as you move floors */
  svg: string
  area: string
  units: string
}

export const PODIUM: Plan = {
  key: 'podium',
  name: 'Podium',
  outline: [
    [-2.1, -1.5],
    [2.1, -1.5],
    [2.1, 1.5],
    [-0.5, 1.5],
    [-0.5, 0.5],
    [-2.1, 0.5],
  ],
  svg: 'M20 150 L180 150 L180 46 L96 46 L96 84 L20 84 Z',
  area: '412 m²',
  units: 'Lobby, plant, two shops',
}

export const TYPICAL: Plan = {
  key: 'typical',
  name: 'Typical',
  outline: [
    [-1.75, -1.35],
    [1.75, -1.35],
    [1.75, 1.35],
    [-0.35, 1.35],
    [-0.35, 0.45],
    [-1.75, 0.45],
  ],
  svg: 'M28 146 L172 146 L172 52 L104 52 L104 88 L28 88 Z',
  area: '338 m²',
  units: 'Four apartments',
}

export const CROWN: Plan = {
  key: 'crown',
  name: 'Crown',
  outline: [
    [-1.3, -1.05],
    [1.3, -1.05],
    [1.3, 1.05],
    [-0.2, 1.05],
    [-0.2, 0.35],
    [-1.3, 0.35],
  ],
  svg: 'M48 138 L152 138 L152 62 L112 62 L112 90 L48 90 Z',
  area: '241 m²',
  units: 'One apartment',
}

export const FLOORS: { plan: Plan; label: string; note: string }[] = [
  { plan: PODIUM, label: 'G', note: 'Street. The shops pay for the lobby.' },
  { plan: PODIUM, label: '01', note: 'Plant, bicycles, the bins nobody photographs.' },
  { plan: TYPICAL, label: '02', note: 'First residential plate. Deepest balconies.' },
  { plan: TYPICAL, label: '03', note: 'Two-bed north, one-bed south.' },
  { plan: TYPICAL, label: '04', note: 'Identical. That is the point of a typical floor.' },
  { plan: TYPICAL, label: '05', note: 'Identical.' },
  { plan: TYPICAL, label: '06', note: 'The parapet opposite drops away here.' },
  { plan: TYPICAL, label: '07', note: 'Last typical plate.' },
  { plan: CROWN, label: '08', note: 'Setback. The terrace is the setback.' },
]

export const FLOOR_H = 0.44
