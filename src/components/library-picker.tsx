import { useId, useRef, useState } from 'react'
import { Bell, MousePointer2, Plus, TextCursorInput } from 'lucide-react'
import { componentLibrary, type LibraryComponent } from '../component-library'
import { Button } from './ui/button'

const entries = [
  { key: 'TextField', Icon: TextCursorInput },
  { key: 'Toast', Icon: Bell },
  { key: 'Button', Icon: MousePointer2 },
] as const

export function LibraryPicker({ onAdd }: { onAdd: (component: LibraryComponent) => void }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()

  return <div className="library-picker"
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false) }}
    onKeyDown={event => {
      if (event.key === 'Escape' && open) {
        event.stopPropagation()
        setOpen(false)
        trigger.current?.focus()
      }
    }}>
    <Button ref={trigger} size="sm" variant="outline" aria-expanded={open} aria-controls={open ? id : undefined}
      onClick={() => setOpen(!open)}><Plus size={14} /> Component</Button>
    {open && <div className="library-popover" id={id} role="group" aria-label="Component library">
      {entries.map(({ key, Icon }) => <button type="button" className="library-option" key={key}
        onClick={() => { onAdd(key); setOpen(false); trigger.current?.focus() }}>
        <Icon size={16} /><span><strong>{componentLibrary[key].label}</strong><small>{componentLibrary[key].description}</small></span>
      </button>)}
    </div>}
  </div>
}
