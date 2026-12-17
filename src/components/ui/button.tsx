import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import type { ComponentProps } from 'react'

const buttonVariants = cva('ui-button', {
  variants: { variant: { default: 'ui-default', outline: 'ui-outline', ghost: 'ui-ghost' }, size: { default: '', icon: 'ui-icon', sm: 'ui-small' } },
  defaultVariants: { variant: 'default', size: 'default' },
})

export function Button({ className, variant, size, asChild = false, ...props }: ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Element = asChild ? Slot : 'button'
  return <Element data-slot="button" className={twMerge(clsx(buttonVariants({ variant, size }), className))} {...props} />
}
