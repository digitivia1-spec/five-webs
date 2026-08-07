/** Per-site tokens. The chrome is shared code, never a shared look: every
 *  surface it renders is drawn from the site that mounted it. */
export type Theme = {
  bg: string
  panel: string
  ink: string
  dim: string
  line: string
  accent: string
  accentInk: string
  display: string
  body: string
  mono: string
  /** uppercase display headings? */
  caps: boolean
  dir?: 'ltr' | 'rtl'
}

export type NavItem = { label: string; href: string; meta?: string }
export type FooterCol = { title: string; items: string[] }
