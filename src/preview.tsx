import { useEffect, useRef, useState } from 'react'
import { Puck, Render, type Config } from '@puckeditor/core'
import { z } from 'zod'
import runner from './runner.bundle.js?raw'
import shadcnStyles from './shadcn-preview.css?raw'
import { validValue, type Block, type Value } from './compiler'
import { portId, stateNode, useProject } from './store'

const documentSource = `<!doctype html><html><head>
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<style>
*{box-sizing:border-box}body{margin:0;color:#eeedf6;font:14px system-ui,sans-serif;display:flow-root}
.counter-card{background:#201e2b;border:1px solid #343045;padding:19px;border-radius:12px}
.counter-icon{display:grid;place-items:center;width:36px;height:36px;border-radius:9px;background:#352a54;color:#cbb5ff;font-size:22px;position:relative}
.counter-icon:before{content:"";width:10px;height:10px;border-top:2px solid;border-right:2px solid;transform:translate(2px,-2px)}.counter-icon:after{content:"";position:absolute;width:14px;height:2px;background:currentColor;transform:rotate(-45deg)}
.counter-card p{color:#a5a1b5;margin:16px 0 4px;font-size:13px}
.counter-card strong{display:block;font-size:40px;line-height:1.1;letter-spacing:-.06em;margin-bottom:17px}
.counter-card button{border:1px solid #4e3d78;border-radius:7px;padding:8px 11px;background:#302749;color:#dfd0ff;font:600 12px system-ui;cursor:pointer}
.counter-card button:hover{background:#49386b}.runner-error{color:#ff9b9b;overflow-wrap:anywhere}
.library-field{display:grid;gap:7px;padding:2px;font-weight:600}
.library-field input{width:100%;border:1px solid #4e4267;border-radius:7px;padding:9px 11px;background:#201e2b;color:#f2ecff;font:inherit;font-weight:400}
.library-field input::placeholder{color:#b1a8c3}
.library-button{border:1px solid #bca6fe;border-radius:7px;background:#a68afa;color:#171027;padding:9px 14px;font:650 13px system-ui;cursor:pointer}
.library-button:hover:not(:disabled){background:#c1aaff}
.library-button:disabled{opacity:.55;cursor:default}
.library-toast{display:flex;align-items:flex-start;justify-content:space-between;gap:9px;border:1px solid #4e4267;border-radius:9px;padding:12px;background:#282137;overflow-wrap:anywhere}
.library-toast strong{display:block;margin-bottom:3px}
.library-toast [role=status] div{color:#c4b9d6;font-size:12px}
.library-toast button{border:0;border-radius:5px;padding:0 5px;background:none;color:#ddd1ee;font:20px system-ui;cursor:pointer}
.library-toast button:hover{background:#4e3d67}
.library-field input:focus-visible,.library-button:focus-visible,.library-toast button:focus-visible{outline:2px solid #c1aaff;outline-offset:-2px}
${shadcnStyles}
</style></head><body><div id="root"></div><script>${runner.replace(/<\/script/gi, '<\\/script')}</script></body></html>`

const messageSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('height'), height: z.number().min(0).max(50000) }),
  z.object({ kind: z.literal('output'), name: z.string(), value: z.unknown() }),
])

function BlockFrame({ id, editing }: { id: string; editing: boolean }) {
  const block = useProject(project => project.blocks.find(item => item.id === id))
  const variables = useProject(project => project.variables)
  const edges = useProject(project => project.edges)
  const emit = useProject(project => project.emit)
  const iframe = useRef<HTMLIFrameElement>(null)
  const [loaded, setLoaded] = useState(false)
  const [height, setHeight] = useState(240)

  useEffect(() => {
    function receive(event: MessageEvent) {
      if (event.source !== iframe.current?.contentWindow) return
      const result = messageSchema.safeParse(event.data)
      if (!result.success) return
      const message = result.data
      if (message.kind === 'height') setHeight(message.height)
      if (message.kind === 'output' && !editing) emit(id, message.name, message.value)
    }
    window.addEventListener('message', receive)
    return () => window.removeEventListener('message', receive)
  }, [editing, emit, id])

  useEffect(() => {
    if (!loaded || !block) return
    const props = Object.fromEntries(block.ports.filter(port => port.direction === 'in').map(port => {
      const wire = edges.find(item => item.target === id && item.targetHandle === portId('in', port.name))
      const value = wire?.source === stateNode
        ? variables.find(item => portId('out', item.id) === wire.sourceHandle)?.value
        : wire?.data?.value
      return [port.name, validValue(port.kind, value) ? value : port.fallback]
    })) as Record<string, Value>
    iframe.current?.contentWindow?.postMessage({
      kind: 'render', code: block.code, props, outputs: block.ports.filter(port => port.direction === 'out').map(port => port.name),
    }, '*')
  }, [block, edges, id, loaded, variables])

  if (!block) return null
  return <iframe ref={iframe} title={block.name} sandbox="allow-scripts" srcDoc={documentSource} onLoad={() => setLoaded(true)}
    style={{ height: editing ? Math.max(32, height) : height, pointerEvents: editing ? 'none' : undefined }}
    className={height === 0 && !editing ? 'block-frame block-frame-empty' : 'block-frame'} />
}

function configFor(blocks: Block[], editing: boolean): Config {
  return {
    components: Object.fromEntries(blocks.map(block => [block.id, {
      label: block.name,
      render: () => <BlockFrame id={block.id} editing={editing} />,
    }])),
  }
}

export function LivePreview() {
  const blocks = useProject(project => project.blocks)
  const data = useProject(project => project.layout)
  return data.content.length ? <Render config={configFor(blocks, false)} data={data} /> : <p className="empty">Build a block or add one in Layout.</p>
}

export function LayoutEditor({ close }: { close: () => void }) {
  const blocks = useProject(project => project.blocks)
  const data = useProject(project => project.layout)
  return <Puck config={configFor(blocks, true)} data={data} iframe={{ enabled: false }}
    onPublish={next => { useProject.getState().setLayout(next); close() }} />
}
