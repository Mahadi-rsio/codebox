import { lazy, Suspense, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Box, Check, ChevronRight, CircleHelp, CodeXml, GitBranch, Layers3, Monitor, PanelTop, Play, Radio, Terminal, X,
} from 'lucide-react'
import '@puckeditor/core/puck.css'
import '@xyflow/react/dist/style.css'
import './styles.css'
import { LibraryPicker } from './components/library-picker'
import type { LibraryComponent } from './component-library'
import { Button } from './components/ui/button'
import { AddState, Blueprint } from './blueprint'
import { LayoutEditor, LivePreview } from './preview'
import { useProject } from './store'
import type { Block } from './compiler'

const SourceEditor = lazy(() => import('./editor').then(module => ({ default: module.SourceEditor })))

function App() {
  const blocks = useProject(project => project.blocks)
  const wireCount = useProject(project => project.edges.length)
  const variableCount = useProject(project => project.variables.length)
  const [builtBlock, setBuiltBlock] = useState<Block | null>(null)
  const [layout, setLayout] = useState(false)
  const [help, setHelp] = useState(false)
  const [status, setStatus] = useState({ text: 'Starter project loaded', error: false })

  function build() {
    try {
      const result = useProject.getState().build()
      setBuiltBlock(result)
      setStatus({ text: `${result.name} built · ${result.ports.length} pins`, error: false })
    } catch (error) {
      setStatus({ text: (error as Error).message, error: true })
    }
  }

  function addComponent(component: LibraryComponent) {
    const block = useProject.getState().addLibraryBlock(component)
    setBuiltBlock(block)
    setStatus({ text: `${block.name} added · ${block.ports.length} pins`, error: false })
  }

  return <div className="app">
    <header className="topbar">
      <div className="brand"><span className="brand-icon"><Box size={20} strokeWidth={2.4} /></span>Code Builder</div>
      <div className="breadcrumb"><ChevronRight size={14} /><span>Starter project</span></div>
      <div className="top-actions">
        <Button variant="ghost" size="icon" title="Quick guide" aria-label="Quick guide" onClick={() => setHelp(true)}><CircleHelp size={17} /></Button>
        <Button variant="outline" aria-pressed={layout} onClick={() => setLayout(!layout)}><Layers3 size={15} /> {layout ? 'Blueprint' : 'Layout'}</Button>
        <Button onClick={build} disabled={layout}><Play size={14} fill="currentColor" /> Build block</Button>
      </div>
    </header>
    <div className="workspace-heading">
      <div><h1>{layout ? 'Layout editor' : 'Visual workspace'}</h1><p>{layout ? 'Arrange your React blocks and publish to the live preview.' : 'Write React, wire shared state, and see your UI update live.'}</p></div>
      <span className="saved"><Check size={14} /> Saved locally</span>
    </div>
    {layout ? <main className="layout-workspace"><LayoutEditor close={() => setLayout(false)} /></main> :
      <main className="workspace">
        <section className="panel source-panel" aria-label="React source">
          <div className="panel-heading"><CodeXml size={17} /><h2>React source</h2></div>
          <div className="file-strip"><span className="file-tab"><span className="tsx-icon">TS</span> Component.tsx</span></div>
          {status.error && <p className="build-error" role="alert">{status.text}</p>}
          <div className="source-editor"><Suspense fallback={<p className="empty">Loading editor…</p>}><SourceEditor /></Suspense></div>
          <div className="panel-footer"><span>TypeScript React</span><span>UTF-8</span></div>
        </section>
        <section className="panel graph-panel" aria-label="Blueprint">
          <div className="panel-heading"><GitBranch size={17} /><h2>Blueprint</h2><div className="blueprint-actions"><LibraryPicker onAdd={addComponent} /><AddState /></div></div>
          <div className="graph-area"><Blueprint builtBlock={builtBlock} /></div>
          <div className="panel-footer"><span>{blocks.length + 1} nodes <span className="middot">·</span> {wireCount} wires</span><span>Match output → input</span></div>
        </section>
        <section className="panel preview-panel" aria-label="Live preview">
          <div className="panel-heading"><Monitor size={17} /><h2>Live preview</h2><span className="live-tag"><i /> Live</span></div>
          <div className="preview-area"><div className="preview-window">
            <div className="window-bar"><div className="window-dots"><i /><i /><i /></div><span>Preview</span></div>
            <div className="preview-content"><LivePreview /></div>
          </div></div>
          <div className="panel-footer"><span><PanelTop size={13} /> Puck canvas</span><span>{variableCount} state {variableCount === 1 ? 'variable' : 'variables'}</span></div>
        </section>
      </main>}
    <footer className="statusbar">
      <span role="status" className={status.error ? 'status-error' : ''}><Terminal size={14} /> {status.text}</span>
      <span><Radio size={14} /> Local project</span>
    </footer>
    {help && <div className="modal-backdrop" onClick={() => setHelp(false)}>
      <section className="guide" role="dialog" aria-modal="true" aria-label="Quick guide" onClick={event => event.stopPropagation()} onKeyDown={event => { if (event.key === 'Escape') setHelp(false) }}>
        <header><h2>Quick guide</h2><Button autoFocus variant="ghost" size="icon" aria-label="Close guide" onClick={() => setHelp(false)}><X size={17} /></Button></header>
        <ol><li>Paste a named React function component with typed props. Click <b>Build block</b>.</li>
          <li>Add shared state and drag matching pins together. Typed callbacks can write to shared state.</li>
          <li>Use <b>Layout</b> to arrange blocks. Publish to update the live preview.</li></ol>
      </section>
    </div>}
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
