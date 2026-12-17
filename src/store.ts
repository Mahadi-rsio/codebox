import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { type Connection, type Edge, type XYPosition } from '@xyflow/react'
import type { Data } from '@puckeditor/core'
import { compile, defaults, validValue, type Block, type Kind, type Value } from './compiler'
import { componentLibrary, type LibraryComponent } from './component-library'
import { sample } from './sample'

export type Variable = { id: string; name: string; kind: Kind; value: Value }
export const stateNode = 'state'
type Wire = Edge<{ value: Value }>
const first = compile(sample, 'block-demo')
const initialState: Variable[] = [
  { id: 'title', name: 'title', kind: 'string', value: 'Weekly activity' },
  { id: 'count', name: 'count', kind: 'number', value: 24 },
]
const edge = (source: string, sourceHandle: string, target: string, targetHandle: string): Wire =>
  ({ id: crypto.randomUUID(), source, sourceHandle, target, targetHandle, type: 'smoothstep' })
export const portId = (direction: 'in' | 'out', name: string) => `${direction}:${name}`

type Project = {
  draft: string
  editingBlockId: string | null
  blocks: Block[]
  variables: Variable[]
  edges: Wire[]
  positions: Record<string, XYPosition>
  layout: Data
  editBlock: (id: string) => void
  setDraft: (draft: string) => void
  setLayout: (layout: Data) => void
  build: () => Block
  addLibraryBlock: (component: LibraryComponent) => Block
  addVariable: (name: string, kind: Kind) => void
  updateVariable: (id: string, value: unknown) => void
  removeVariable: (id: string) => void
  removeBlock: (id: string) => void
  connect: (connection: Connection) => void
  deleteEdges: (ids: string[]) => void
  move: (id: string, position: XYPosition) => void
  emit: (id: string, name: string, value: unknown) => void
}

function appendBlock(project: Project, block: Block) {
  const bottom = Math.max(-100, ...project.blocks.map(item => (project.positions[item.id]?.y ?? 150) + Math.max(0, item.ports.length - 5) * 32))
  return {
    blocks: [...project.blocks, block],
    positions: { ...project.positions, [block.id]: { x: 282, y: bottom + 250 } },
    layout: { ...project.layout, content: [...project.layout.content, { type: block.id, props: { id: crypto.randomUUID() } }] },
  }
}

function endpoint(project: Pick<Project, 'variables' | 'blocks'>, node: string, handle: string | null | undefined, direction: 'in' | 'out') {
  if (!handle?.startsWith(`${direction}:`)) return
  const name = handle.slice(direction.length + 1)
  if (node === stateNode) return project.variables.find(variable => variable.id === name)?.kind
  return project.blocks.find(block => block.id === node)?.ports.find(port => port.direction === direction && port.name === name)?.kind
}

export function compatible(project: Pick<Project, 'variables' | 'blocks'>, wire: Pick<Edge, 'source' | 'target' | 'sourceHandle' | 'targetHandle'>) {
  if (wire.source === wire.target) return false
  const kind = endpoint(project, wire.source, wire.sourceHandle, 'out')
  return Boolean(kind && kind === endpoint(project, wire.target, wire.targetHandle, 'in'))
}

export const useProject = create<Project>()(persist((set, get) => ({
  draft: sample,
  editingBlockId: null,
  blocks: [first],
  variables: initialState,
  edges: [
    edge(stateNode, 'out:title', first.id, 'in:title'),
    edge(stateNode, 'out:count', first.id, 'in:count'),
    edge(first.id, 'out:onCountChange', stateNode, 'in:count'),
  ],
  positions: { state: { x: 10, y: 110 }, [first.id]: { x: 282, y: 150 } },
  layout: { root: {}, content: [{ type: first.id, props: { id: 'demo-instance' } }] },
  editBlock: id => {
    const block = get().blocks.find(item => item.id === id)
    if (block) set({ draft: block.source, editingBlockId: id })
  },
  setDraft: draft => set({ draft }),
  setLayout: layout => set({ layout }),
  build: () => {
    const candidate = compile(get().draft, `block-${crypto.randomUUID()}`)
    const { blocks, editingBlockId } = get()
    const namedBlock = blocks.find(block => block.name === candidate.name)
    const editingBlock = blocks.find(block => block.id === editingBlockId)
    if (editingBlock && namedBlock && namedBlock.id !== editingBlock.id) {
      throw new Error(`A block named "${candidate.name}" already exists. Choose a different name.`)
    }
    const previous = editingBlock ?? namedBlock
    const block = previous ? { ...candidate, id: previous.id } : candidate
    set(project => {
      if (!previous) return { ...appendBlock(project, block), editingBlockId: null }
      const blocks = project.blocks.map(item => item.id === block.id ? block : item)
      return {
        blocks,
        editingBlockId: null,
        edges: project.edges.filter(wire => compatible({ variables: project.variables, blocks }, wire)),
      }
    })
    return block
  },
  addLibraryBlock: component => {
    const usedNames = new Set(get().blocks.map(block => block.name))
    let name: string = component
    for (let suffix = 2; usedNames.has(name); suffix++) name = `${component}${suffix}`
    const source = componentLibrary[component].source.replace(`function ${component}(`, `function ${name}(`)
    const block = compile(source, `block-${crypto.randomUUID()}`)
    set(project => appendBlock(project, block))
    return block
  },
  addVariable: (name, kind) => {
    const cleaned = name.trim()
    if (!cleaned || get().variables.some(variable => variable.name === cleaned)) throw new Error('Enter a unique state name.')
    set(project => ({ variables: [...project.variables, { id: crypto.randomUUID(), name: cleaned, kind, value: defaults[kind] }] }))
  },
  updateVariable: (id, value) => set(project => ({
    variables: project.variables.map(variable => variable.id === id && validValue(variable.kind, value) ? { ...variable, value } : variable),
  })),
  removeVariable: id => set(project => ({
    variables: project.variables.filter(variable => variable.id !== id),
    edges: project.edges.filter(wire => !(wire.source === stateNode && wire.sourceHandle === portId('out', id)) && !(wire.target === stateNode && wire.targetHandle === portId('in', id))),
  })),
  removeBlock: id => set(project => {
    const positions = { ...project.positions }
    delete positions[id]
    return {
      positions,
      editingBlockId: project.editingBlockId === id ? null : project.editingBlockId,
      blocks: project.blocks.filter(block => block.id !== id),
      edges: project.edges.filter(wire => wire.source !== id && wire.target !== id),
      layout: { ...project.layout, content: project.layout.content.filter(item => item.type !== id) },
    }
  }),
  connect: connection => {
    if (!compatible(get(), connection) || !connection.sourceHandle || !connection.targetHandle) return
    const wire = edge(connection.source, connection.sourceHandle, connection.target, connection.targetHandle)
    set(project => ({
      edges: [
        ...project.edges.filter(item => item.target !== stateNode
          ? item.target !== wire.target || item.targetHandle !== wire.targetHandle
          : item.source !== wire.source || item.sourceHandle !== wire.sourceHandle || item.target !== wire.target || item.targetHandle !== wire.targetHandle),
        wire,
      ],
    }))
  },
  deleteEdges: ids => set(project => ({ edges: project.edges.filter(wire => !ids.includes(wire.id)) })),
  move: (id, position) => set(project => ({ positions: { ...project.positions, [id]: position } })),
  emit: (id, name, value) => {
    const project = get()
    const block = project.blocks.find(item => item.id === id)
    const port = block?.ports.find(item => item.direction === 'out' && item.name === name)
    if (!port || !validValue(port.kind, value)) return

    const output = portId('out', name)
    const input = block?.ports.find(item => item.direction === 'in' && item.kind === port.kind &&
      name === `on${item.name[0]?.toUpperCase()}${item.name.slice(1)}Change`)
    const stateIds = new Set<string>()
    let changed = false
    const edges = project.edges.map(wire => {
      const emits = wire.source === id && wire.sourceHandle === output
      if (emits && wire.target === stateNode) {
        stateIds.add(wire.targetHandle!.slice(3))
        return wire
      }
      // A controlled input can acknowledge a direct value, such as dismissing a toast.
      const acknowledges = input && wire.source !== stateNode && wire.target === id &&
        wire.targetHandle === portId('in', input.name)
      if ((!emits && !acknowledges) || Object.is(wire.data?.value, value)) return wire
      changed = true
      return { ...wire, data: { value } }
    })
    if (!changed && !stateIds.size) return
    set({
      edges: changed ? edges : project.edges,
      variables: stateIds.size ? project.variables.map(variable => stateIds.has(variable.id) && validValue(variable.kind, value) &&
        !Object.is(variable.value, value) ? { ...variable, value } : variable) : project.variables,
    })
  },

}), { name: 'code-builder-project-v1' }))
