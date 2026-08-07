export type Finish = {
  code: string
  name: string
  note: string
  /** base coat */
  color: [number, number, number]
  metalness: number
  roughness: number
  clearcoat: number
  clearcoatRoughness: number
  /** how much the flake normal map bites */
  flake: number
  /** studio accent, drives the rim light and the UI */
  accent: string
  price: string
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
]

export const FINISHES: Finish[] = [
  {
    code: 'F01',
    name: 'Nardo',
    note: 'Solid grey, no flake at all. Every panel gap shows. That is the test.',
    color: rgb('#8e9195'),
    metalness: 0.05,
    roughness: 0.28,
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    flake: 0.02,
    accent: '#d9dde1',
    price: 'standard',
  },
  {
    code: 'F02',
    name: 'Ember',
    note: 'Four coats. The flake is aluminium, forty microns, and it moves under the light.',
    color: rgb('#8f1a12'),
    metalness: 0.82,
    roughness: 0.19,
    clearcoat: 1,
    clearcoatRoughness: 0.03,
    flake: 0.85,
    accent: '#ff5a3c',
    price: '+ 1,400',
  },
  {
    code: 'F03',
    name: 'Satin bronze',
    note: 'No clearcoat. You can feel the texture through a glove, and it marks if you are careless.',
    color: rgb('#8a6a3c'),
    metalness: 0.88,
    roughness: 0.46,
    clearcoat: 0.08,
    clearcoatRoughness: 0.5,
    flake: 0.35,
    accent: '#e0a552',
    price: '+ 2,100',
  },
  {
    code: 'F04',
    name: 'Raw forged',
    note: 'Unpainted. Machined, then brushed by hand in one direction and lacquered clear.',
    color: rgb('#b9bcc0'),
    metalness: 1,
    roughness: 0.31,
    clearcoat: 0.55,
    clearcoatRoughness: 0.14,
    flake: 0.5,
    accent: '#cfd6de',
    price: '+ 3,600',
  },
  {
    code: 'F05',
    name: 'Ink',
    note: 'Black over black. In the shade it is a silhouette, in the sun it is a mirror.',
    color: rgb('#111214'),
    metalness: 0.35,
    roughness: 0.12,
    clearcoat: 1,
    clearcoatRoughness: 0.015,
    flake: 0.18,
    accent: '#7f8b98',
    price: '+ 900',
  },
]
