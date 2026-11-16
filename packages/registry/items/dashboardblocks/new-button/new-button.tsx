import { PlusIcon } from "lucide-react";
'use client'

import type { ComponentProps, ReactNode } from 'react'

import { Button } from '@reg/shadcn/button/button'

/** A button that creates something, with a plus before its label, such as New key. @default size 'sm' */
function NewButton({
  children,
  size = 'sm',
  ...props
}: Omit<ComponentProps<typeof Button>, 'children'> & { children: ReactNode }) {
  return (
    <Button size={size} {...props}>
      <PlusIcon
        data-icon='inline-start'
      />
      {children}
    </Button>
  )
}

export { NewButton }
