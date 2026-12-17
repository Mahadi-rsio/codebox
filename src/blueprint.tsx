import { useEffect, useMemo, useState, type FormEvent } from 'react'
import {
  Background, BackgroundVariant, Controls, Handle, Position, ReactFlow, useReactFlow, useStore, useUpdateNodeInternals,
  type Edge, type Node, type NodeProps,
} from '@xyflow/react'
import { Braces, Boxes, ChevronDown, CodeXml, Pencil, Plus, Trash2, X } from 'lucide-react'
import { Button } from './components/ui/button'
import { kinds, kindSchema, type Block, type Kind } from './compiler'
import { compatible, portId, stateNode, useProject, type Variable } from './store'

function StateValue({ variable }: { variable: Variable }) {
  const update = useProject(project => project.updateVariable)
  if (variable.kind === 'boolean') {
    return <select className="nodrag" aria-label={variable.name} value={String(variable.value)} onChange={event => update(variable.id, event.target.value === 'true')}>
      <option>true</option><option>false</option>
    </select>
  }
  return <input className="nodrag" aria-label={variable.name} type={variable.kind === 'number' ? 'number' : 'text'} value={String(variable.value)}
    onChange={event => update(variable.id, variable.kind === 'number' ? event.target.valueAsNumber : event.target.value)} />
}

function StateNode({ id }: NodeProps) {
  const variables = useProject(project => project.variables)
  const remove = useProject(project => project.removeVariable)
  const refresh = useUpdateNodeInternals()
  const signature = variables.map(variable => variable.id).join(',')
  useEffect(() => refresh(id), [id, refresh, signature])
  return <article className="graph-node state-node">
    <header><span className="node-icon"><Braces size={15} /></span><span><b>Shared state</b><small>VARIABLES</small></span></header>
    <div className="node-body">
      {variables.map(variable => <div className="variable" key={variable.id}>
        <Handle id={portId('in', variable.id)} type="target" position={Position.Left} className={variable.kind} title={`${variable.name} · ${variable.kind} input`} />
        <div className="variable-label"><label>{variable.name}</label><span className={`type ${variable.kind}`}>{variable.kind}</span>
          <button className="nodrag remove-var" title={`Remove ${variable.name}`} aria-label={`Remove ${variable.name}`} onClick={() => remove(variable.id)}><X size={11} /></button>
        </div>
        <StateValue variable={variable} />
        <Handle id={portId('out', variable.id)} type="source" position={Position.Right} className={variable.kind} title={`${variable.name} · ${variable.kind} output`} />
      </div>)}
      {!variables.length && <p className="node-empty">Add a state variable.</p>}
    </div>
  </article>
}

function ComponentNode({ id }: NodeProps) {
  const block = useProject(project => project.blocks.find(block => block.id === id))
  const refresh = useUpdateNodeInternals()
  const signature = block?.ports.map(port => portId(port.direction, port.name)).join(',')
  useEffect(() => refresh(id), [id, refresh, signature])
  if (!block) return null
  return <article className="graph-node component-node">
    <header><span className="node-icon"><CodeXml size={15} /></span><span><b>{block.name}</b><small>REACT COMPONENT</small></span>
      <div className="node-actions">
        <button className="nodrag" title={`Edit ${block.name} source`} aria-label={`Edit ${block.name} source`}
          onClick={() => useProject.getState().editBlock(id)}><Pencil size={11} /></button>
        <button className="nodrag" title={`Remove ${block.name}`} aria-label={`Remove ${block.name}`}
          onClick={() => useProject.getState().removeBlock(id)}><X size={12} /></button>
      </div>
    </header>
    <div className="node-body">
      {block.ports.map(port => <div key={portId(port.direction, port.name)} className={`port port-${port.direction}`}>
        <Handle id={portId(port.direction, port.name)} type={port.direction === 'in' ? 'target' : 'source'} position={port.direction === 'in' ? Position.Left : Position.Right} className={port.kind} title={`${port.name} · ${port.kind} ${port.direction === 'in' ? 'input' : 'output'}`} />
        <span>{port.name}</span><span className={`type ${port.kind}`}>{port.kind}</span>
      </div>)}
      {!block.ports.length && <p className="node-empty">No supported props</p>}
    </div>
  </article>
}

const nodeTypes = { state: StateNode, component: ComponentNode }
const colors: Record<Kind, string> = { string: '#ad8cff', number: '#61c9ad', boolean: '#efad75' }

function RevealBuild({ block }: { block: Block | null }) {
  const measured = useStore(flow => Boolean(block && flow.nodeLookup.get(block.id)?.measured?.width))
  const { fitBounds, getNodes, getNodesBounds, viewportInitialized } = useReactFlow()
  useEffect(() => {
    if (!block || !measured || !viewportInitialized) return
    void fitBounds(getNodesBounds(getNodes()), { padding: 0.16 })
  }, [block, measured, viewportInitialized, fitBounds, getNodesBounds, getNodes])
  return null
}

export function Blueprint({ builtBlock }: { builtBlock: Block | null }) {
  const blocks = useProject(project => project.blocks)
  const positions = useProject(project => project.positions)
  const variables = useProject(project => project.variables)
  const edges = useProject(project => project.edges)
  const move = useProject(project => project.move)
  const [selected, setSelected] = useState<string[]>([])
  const nodes = useMemo<Node[]>(() => [
    { id: stateNode, type: 'state', position: positions[stateNode], data: {}, deletable: false },
    ...blocks.map(block => ({ id: block.id, type: 'component', position: positions[block.id], data: {}, deletable: false })),
  ], [blocks, positions])
  const wires = useMemo<Edge[]>(() => edges.map(wire => {
    const kind = wire.source === stateNode
      ? variables.find(variable => portId('out', variable.id) === wire.sourceHandle)?.kind
      : blocks.find(block => block.id === wire.source)?.ports.find(port => portId('out', port.name) === wire.sourceHandle)?.kind
    const color = colors[kind ?? 'string']
    return { ...wire, selected: selected.includes(wire.id), style: { stroke: color, strokeWidth: selected.includes(wire.id) ? 3 : 1.8, opacity: wire.target === stateNode ? 0.58 : 0.92 } }
  }), [blocks, edges, selected, variables])
  return <ReactFlow nodes={nodes} edges={wires} nodeTypes={nodeTypes} fitView fitViewOptions={{ maxZoom: 1.12, padding: 0.16 }}
    minZoom={0.15} maxZoom={2} nodesFocusable={false} connectionRadius={22}
    onNodesChange={changes => changes.forEach(change => {
      if (change.type === 'position' && change.position) move(change.id, change.position)
    })}
    onEdgesChange={changes => {
      const removed = changes.flatMap(change => change.type === 'remove' ? [change.id] : [])
      if (removed.length) useProject.getState().deleteEdges(removed)
      const selections = changes.filter(change => change.type === 'select')
      if (selections.length) setSelected(current => selections.reduce((ids, change) => change.selected ? [...new Set([...ids, change.id])] : ids.filter(id => id !== change.id), current))
    }}
    onConnect={useProject.getState().connect} isValidConnection={wire => compatible(useProject.getState(), wire)}
    >
    <RevealBuild block={builtBlock} />
    <Background variant={BackgroundVariant.Dots} gap={19} size={1.1} color="#363240" />
    <Controls position="bottom-left" showInteractive={false} />
    {!!selected.length && <Button className="delete-wire" variant="outline" size="sm" onClick={() => { useProject.getState().deleteEdges(selected); setSelected([]) }}><Trash2 size={13} /> Remove wire</Button>}
  </ReactFlow>
}

export function AddState() {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [kind, setKind] = useState<Kind>('string')
  const [error, setError] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    try {
      useProject.getState().addVariable(name, kind)
      setOpen(false)
      setName('')
      setError('')
    } catch (error) { setError((error as Error).message) }
  }
  return <div className="add-state">
    <Button size="sm" variant="outline" aria-expanded={open} onClick={() => setOpen(!open)}><Plus size={14} /> State <ChevronDown size={12} /></Button>
    {open && <form className="state-form" onSubmit={submit}>
      <header><Boxes size={15} /> New state variable</header>
      <label>Name<input value={name} onChange={event => setName(event.target.value)} autoFocus required /></label>
      <label>Type<select aria-label="Type" value={kind} onChange={event => setKind(kindSchema.parse(event.target.value))}>{kinds.map(value => <option key={value}>{value}</option>)}</select></label>
      {error && <p role="alert">{error}</p>}
      <Button size="sm" type="submit">Add variable</Button>
    </form>}
  </div>
}
