import ts from 'typescript'
import { z } from 'zod'
import { allowedImports } from './preview-modules'

export const kinds = ['string', 'number', 'boolean'] as const
export const kindSchema = z.enum(kinds)
export const valueSchema = z.union([z.string(), z.number(), z.boolean()])
export type Kind = z.infer<typeof kindSchema>
export type Value = z.infer<typeof valueSchema>
export type Port = { name: string; kind: Kind; direction: 'in' | 'out'; fallback: Value }
export type Block = { id: string; name: string; source: string; code: string; ports: Port[] }
export const defaults: Record<Kind, Value> = { string: '', number: 0, boolean: false }
export const validValue = (kind: Kind, value: unknown): value is Value =>
  valueSchema.safeParse(value).success && typeof value === kind

function kindOf(node?: ts.TypeNode): Kind | undefined {
  switch (node?.kind) {
    case ts.SyntaxKind.StringKeyword: return 'string'
    case ts.SyntaxKind.NumberKeyword: return 'number'
    case ts.SyntaxKind.BooleanKeyword: return 'boolean'
  }
}

function literal(node?: ts.Expression): Value | undefined {
  if (!node) return
  if (ts.isStringLiteralLike(node)) return node.text
  if (ts.isNumericLiteral(node)) return Number(node.text)
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(node.operand)) return -Number(node.operand.text)
  if (node.kind === ts.SyntaxKind.TrueKeyword) return true
  if (node.kind === ts.SyntaxKind.FalseKeyword) return false
}

export function compile(source: string, id: string): Block {
  if (!source.trim()) throw new Error('Enter a React component first.')
  const file = ts.createSourceFile('Component.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const funcs = new Map<string, ts.FunctionDeclaration | ts.ArrowFunction | ts.FunctionExpression>()
  const annotations = new Map<string, ts.TypeNode>()
  let exported: ts.Node | undefined
  for (const statement of file.statements) {
    if (ts.isImportDeclaration(statement) && !statement.importClause?.isTypeOnly &&
      (!ts.isStringLiteral(statement.moduleSpecifier) || !allowedImports.has(statement.moduleSpecifier.text))) {
      throw new Error('Unsupported import. Use React or the shadcn modules available in the component picker.')
    }
    if (ts.isFunctionDeclaration(statement)) {
      if (statement.name) funcs.set(statement.name.text, statement)
      if (statement.modifiers?.some(modifier => modifier.kind === ts.SyntaxKind.DefaultKeyword)) exported = statement
    }
    if (ts.isVariableStatement(statement)) {
      for (const { name, initializer, type } of statement.declarationList.declarations) {
        if (ts.isIdentifier(name) && initializer && (ts.isArrowFunction(initializer) || ts.isFunctionExpression(initializer))) {
          funcs.set(name.text, initializer)
          if (type) annotations.set(name.text, type)
        }
      }
    }
    if (ts.isExportAssignment(statement) && !statement.isExportEquals) exported = statement.expression
  }
  let buildSource = source
  if (!exported) {
    const candidates = [...funcs.keys()].filter(name => /^[A-Z]/.test(name))
    if (candidates.length === 1) {
      exported = ts.factory.createIdentifier(candidates[0])
      buildSource += `\nexport default ${candidates[0]};`
    }
  }
  const emitted = ts.transpileModule(buildSource, {
    fileName: file.fileName,
    reportDiagnostics: true,
    compilerOptions: { jsx: ts.JsxEmit.React, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, esModuleInterop: true },
  })
  const error = emitted.diagnostics?.find(item => item.category === ts.DiagnosticCategory.Error)
  if (error) throw new Error(ts.flattenDiagnosticMessageText(error.messageText, '\n'))

  const component = exported && ts.isIdentifier(exported) ? funcs.get(exported.text) : exported
  if (!component || (!ts.isFunctionDeclaration(component) && !ts.isFunctionExpression(component) && !ts.isArrowFunction(component))) {
    throw new Error('Provide one named React function component or explicitly default-export the component to build.')
  }

  const param = component.parameters[0]
  const annotation = exported && ts.isIdentifier(exported) ? annotations.get(exported.text) : undefined
  const annotatedProps = annotation && ts.isTypeReferenceNode(annotation) &&
    ['FC', 'React.FC', 'FunctionComponent', 'React.FunctionComponent'].includes(annotation.typeName.getText(file))
    ? annotation.typeArguments?.[0] : undefined
  const declared = param?.type ?? annotatedProps
  const typeName = declared && ts.isTypeReferenceNode(declared) ? declared.typeName.getText(file) : undefined
  const type = file.statements.find(node => (ts.isTypeAliasDeclaration(node) || ts.isInterfaceDeclaration(node)) && node.name.text === typeName)
  const shape = type && ts.isTypeAliasDeclaration(type) ? type.type : declared
  const members = type && ts.isInterfaceDeclaration(type) ? type.members : shape && ts.isTypeLiteralNode(shape) ? shape.members : []
  const fallbacks = new Map<string, Value>()
  if (param && ts.isObjectBindingPattern(param.name)) {
    for (const item of param.name.elements) {
      const value = literal(item.initializer)
      if (value !== undefined && !item.dotDotDotToken) fallbacks.set((item.propertyName ?? item.name).getText(file), value)
    }
  }
  const ports: Port[] = []
  for (const member of members) {
    if (!ts.isPropertySignature(member) && !ts.isMethodSignature(member)) continue
    if (!ts.isIdentifier(member.name) && !ts.isStringLiteral(member.name)) continue
    const name = member.name.text
    const callback = ts.isMethodSignature(member) || (member.type && ts.isFunctionTypeNode(member.type)) ? (ts.isMethodSignature(member) ? member : member.type as ts.FunctionTypeNode) : undefined
    const kind = callback ? kindOf(callback.parameters[0]?.type) : kindOf(member.type)
    if (!kind) continue
    const fallback = fallbacks.get(name)
    ports.push({ name, kind, direction: callback ? 'out' : 'in', fallback: validValue(kind, fallback) ? fallback : defaults[kind] })
  }
  if (!declared) {
    for (const [name, fallback] of fallbacks) ports.push({ name, fallback, kind: typeof fallback as Kind, direction: 'in' })
  }
  const name = exported && ts.isIdentifier(exported) ? exported.text : ts.isArrowFunction(component) ? 'Component' : component.name?.text ?? 'Component'
  return { id, name, source, code: emitted.outputText, ports }
}
