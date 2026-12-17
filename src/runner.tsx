import React, { Component, type ErrorInfo, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import * as button from './components/ui/button'
import * as input from './components/ui/input'
import * as dropdownMenu from './components/ui/dropdown-menu'
import * as switchControl from './components/ui/switch'
import * as checkbox from './components/ui/checkbox'
import * as sonner from './components/ui/sonner'
import { previewModules } from './preview-modules'

const modules = new Map<string, object>([
  ['react', React],
  [previewModules.button, button],
  [previewModules.input, input],
  [previewModules.dropdownMenu, dropdownMenu],
  [previewModules.switch, switchControl],
  [previewModules.checkbox, checkbox],
  [previewModules.sonner, sonner],
])

const root = createRoot(document.getElementById('root')!)
let currentCode: string | undefined
let View: React.ComponentType<Record<string, unknown>>
const send = (message: object) => parent.postMessage(message, '*')
const reportHeight = () => send({ kind: 'height', height: document.body.offsetHeight })
let mounted = false

class Boundary extends Component<{ children: ReactNode }, { error: string }> {
  state = { error: '' }
  componentDidMount() { mounted = true; reportHeight() }
  static getDerivedStateFromError(error: Error) { return { error: error.message } }
  componentDidCatch(error: Error, _info: ErrorInfo) { send({ kind: 'error', message: error.message }) }
  render() { return this.state.error ? <p className="runner-error">{this.state.error}</p> : this.props.children }
}

window.addEventListener('message', event => {
  if (event.source !== parent || event.data?.kind !== 'render') return
  const { code, props, outputs } = event.data
  try {
    if (currentCode !== code) {
      const module = { exports: {} as { default?: typeof View } }
      const load = new Function('require', 'module', 'exports', 'React', code)
      load((name: string) => {
        const dependency = modules.get(name)
        if (dependency) return dependency
        throw new Error(`Unsupported import "${name}"`)
      }, module, module.exports, React)
      if (typeof module.exports.default !== 'function') throw new Error('A default function component is required.')
      View = module.exports.default
      currentCode = code
    }
    const wiredProps = { ...props }
    for (const name of outputs) wiredProps[name] = (value: unknown) => send({ kind: 'output', name, value })
    root.render(<Boundary key={code}><View {...wiredProps} /></Boundary>)
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    send({ kind: 'error', message })
    root.render(<p className="runner-error">{message}</p>)
  }
})
window.addEventListener('error', event => send({ kind: 'error', message: event.message }))
new ResizeObserver(() => { if (mounted) reportHeight() }).observe(document.body)
