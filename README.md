# Code Builder

Code Builder is a browser-based visual app builder. Paste a React component into Monaco, build a reusable block, wire its props to shared state, and arrange instances in Puck.

## Run locally

Use Node.js 22.12+ or 24 and npm.

```sh
npm ci
npm run dev
```

1. Open the Vite URL. The starter counter has its title and count wired to shared state. Click **Add activity** in the live preview to see the callback update the count.
2. Paste a React function component and click **Build block**. The blueprint zooms to show the result. Building a new component name adds a block and a preview instance. Building an existing name updates that block. Use the pencil on a node to edit it in place, including renaming it. Compatible wires stay connected.
3. Use **Component** in the blueprint to add shadcn Button, Dropdown Menu, Sonner, Text field, Switch, or Checkbox, or the inline Toast, with editable source and typed pins. Each addition creates a new node and adds it to the preview.
4. Use **State** to add a variable. Drag a variable's right pin to a matching prop input. Drag a callback output to the variable's left pin to update that variable. Select an edge to remove it.
5. Open **Layout** to arrange or duplicate block instances. Use **Publish** to save the arrangement to the local preview.

```tsx
type Props = {
  label: string
  enabled: boolean
  onToggle: (value: boolean) => void
}

export default function Toggle({ label = 'Notifications', enabled = false, onToggle }: Props) {
  return <button onClick={() => onToggle?.(!enabled)}>{label}: {enabled ? 'On' : 'Off'}</button>
}
```

You can connect matching component pins directly. For example, connect Button `onPress` to Toast `open`. To share the same toggle with other blocks, add a boolean state variable instead. Wire Button `onPress` into that variable and wire the variable into Toast `open`. Wire Toast `onOpenChange` back into the same variable so dismissing the toast resets it.

## Scope

- Source supports one named React function component or an explicit default export, with React imports, built-in shadcn imports, and helpers in the same file. Props can use an inline object type, a local interface, or a local object type alias on the first parameter or in a React.FC annotation.
- Pins support strings, numbers, booleans, and callbacks whose first argument has one of those types. Unconnected inputs use a primitive destructuring default when available. Untyped destructured primitive defaults also create input pins.
- Instances of a block share its wiring. Zustand persists source, blocks, variables, positions, connections, direct wire values, and layout in the current browser. Publishing a layout updates that browser's preview.
- Runtime React code executes in sandboxed iframes. The browser preview provides React, the built-in shadcn components, and their preview styles. Inline styles work for custom components.
- V1 has a single local project and no deployment/export flow.

## Verification

```sh
npm run build
npx playwright install chromium
npm test
```

Set `CHROMIUM_PATH` to use an existing Chromium executable. The browser tests exercise both directions of state propagation, local persistence, TSX compilation, pin dragging, and Puck publishing.
