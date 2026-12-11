import { Cloud, FileText, Hammer, Palette, PenTool, Phone, Rocket, StickyNote, Wrench } from 'lucide-react'
import { BRAND_PATHS } from '../data/brandIcons'

// Icon for each tool on the profile cards. Brand logos come from Simple Icons
// (CC0, see data/brandIcons.js), drawn in one color to suit the dark cards. AWS and Adobe have asked
// Simple Icons not to ship their logos, and FigJam has none, so those use a
// generic icon, as do the Services room's "How we work" steps.
const GENERIC = {
  AWS: Cloud,
  FigJam: StickyNote,
  'Adobe CC': Palette,
  'Discovery call': Phone,
  Proposal: FileText,
  Design: PenTool,
  Build: Hammer,
  'Launch & support': Rocket,
}

const SIZE = 14

export function ToolIcon({ name }) {
  const path = BRAND_PATHS[name]
  if (path) {
    return (
      <svg className="tool-icon" width={SIZE} height={SIZE} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
        <path d={path} />
      </svg>
    )
  }
  // anything not listed gets a neutral wrench, so new tools never show up bare
  const Icon = GENERIC[name] ?? Wrench
  return <Icon className="tool-icon" size={SIZE} strokeWidth={2} aria-hidden="true" />
}
