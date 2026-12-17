import * as SwitchPrimitive from '@radix-ui/react-switch'
import type { ComponentProps } from 'react'

export function Switch({ className = '', ...props }: ComponentProps<typeof SwitchPrimitive.Root>) {
  return <SwitchPrimitive.Root data-slot="switch" className={`shadcn-switch ${className}`} {...props}>
    <SwitchPrimitive.Thumb data-slot="switch-thumb" className="shadcn-switch-thumb" />
  </SwitchPrimitive.Root>
}
