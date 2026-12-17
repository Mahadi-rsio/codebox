export const previewModules = {
  button: '@/components/ui/button',
  input: '@/components/ui/input',
  dropdownMenu: '@/components/ui/dropdown-menu',
  switch: '@/components/ui/switch',
  checkbox: '@/components/ui/checkbox',
  sonner: '@/components/ui/sonner',
} as const

export const allowedImports = new Set<string>(['react', ...Object.values(previewModules)])
