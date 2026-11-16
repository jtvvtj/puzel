'use client'

import { Link, type LinkProps } from '@reg/dashboardblocks/link/link'

import { buttonVariants } from '@reg/shadcn/button/button'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@reg/shadcn/tooltip/tooltip'

import { cn } from '@reg/lib/utils'

interface TooltipLinkProps extends Omit<LinkProps, 'aria-label'> {
  /** The link's name, shown in its tooltip, such as `Open as a page`. */
  label: string
}

function IconButtonLink({ className, ...props }: LinkProps) {
  return (
    <Link
      className={cn(buttonVariants({ size: 'icon-sm', variant: 'ghost' }), className)}
      {...props}
    />
  )
}

/** A link that leads somewhere, drawn as a button with its label, such as View activity. @default size 'sm', variant 'outline' */
function ButtonLink({
  className,
  size = 'sm',
  variant = 'outline',
  ...props
}: LinkProps &
  Pick<NonNullable<Parameters<typeof buttonVariants>[0]>, 'size' | 'variant'>) {
  return <Link className={cn(buttonVariants({ size, variant }), className)} {...props} />
}

/** An icon that links somewhere, drawn as a ghost icon button, with its label in a tooltip. */
function TooltipLink({ children, label, ...props }: TooltipLinkProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger aria-label={label} asChild>
          <IconButtonLink {...props}>{children}</IconButtonLink>
        </TooltipTrigger>
        <TooltipContent>{label}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export { ButtonLink, TooltipLink }
export type { TooltipLinkProps }
