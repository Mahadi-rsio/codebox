import Editor, { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/editor/editor.api.js'
import 'monaco-editor/languages/definitions/typescript/register.js'
import EditorWorker from 'monaco-editor/editor/editor.worker.js?worker'
import { useProject } from './store'

self.MonacoEnvironment = { getWorker: () => new EditorWorker() }
loader.config({ monaco })

export function SourceEditor() {
  const draft = useProject(project => project.draft)
  return <Editor language="typescript" path="file:///Component.tsx" value={draft}
    onChange={value => useProject.getState().setDraft(value ?? '')}
    beforeMount={editor => editor.editor.defineTheme('builder', {
      base: 'vs-dark', inherit: true,
      rules: [
        { token: 'keyword', foreground: 'C59CFF' },
        { token: 'string', foreground: 'A6D59C' },
        { token: 'number', foreground: 'F0B689' },
        { token: 'type.identifier', foreground: '83CBDF' },
        { token: 'delimiter', foreground: 'AAA4BB' },
      ],
      colors: { 'editor.background': '#141319', 'editor.foreground': '#ded9ed', 'editorLineNumber.foreground': '#696378', 'editorLineNumber.activeForeground': '#b2a8c8', 'editor.lineHighlightBackground': '#1d1a26', 'editor.selectionBackground': '#443364' },
    })}
    theme="builder"
    options={{ fontFamily: '"JetBrains Mono", "SFMono-Regular", Consolas, monospace', fontSize: 12, lineHeight: 22,
      minimap: { enabled: false }, scrollBeyondLastLine: false, tabSize: 2, automaticLayout: true, wordWrap: 'on',
      lineNumbersMinChars: 3, padding: { top: 12 }, overviewRulerLanes: 0, folding: false, renderLineHighlight: 'none' }} />
}
