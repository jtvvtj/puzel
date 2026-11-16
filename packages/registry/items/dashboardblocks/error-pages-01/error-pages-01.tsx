import { ArrowLeftIcon, ArrowRightIcon, BlocksIcon, ChevronRightIcon, FileTextIcon, LayoutDashboardIcon, LifeBuoyIcon } from "lucide-react";
'use client'

import { ErrorPageLayout } from '@reg/dashboardblocks/error-pages/error-pages'
import { type FormEvent, type ReactNode, useId, useState } from 'react'

import { Button, buttonVariants } from '@reg/shadcn/button/button'
import { Input } from '@reg/shadcn/input/input'

interface ErrorPageLink {
  description: string
  href: string
  icon: ReactNode
  title: string
}

interface ErrorPages1Props {
  brand?: ReactNode
  homeHref: string
  links: ErrorPageLink[]
  onSearch?: (query: string) => void
  path?: string
}

const exampleProps: ErrorPages1Props = {
  brand: (
    <>
      <span className='bg-primary text-primary-foreground flex size-7 items-center justify-center rounded-md [&_svg]:size-4'>
        <BlocksIcon
        />
      </span>
      Acme Analytics
    </>
  ),
  homeHref: '#',
  links: [
    {
      description: 'Every dashboard in the workspace',
      href: '#',
      icon: (
        <LayoutDashboardIcon
        />
      ),
      title: 'Dashboards',
    },
    {
      description: 'Scheduled and saved reports',
      href: '#',
      icon: (
        <FileTextIcon
        />
      ),
      title: 'Reports',
    },
    {
      description: 'Guides and answers',
      href: '#',
      icon: (
        <LifeBuoyIcon
        />
      ),
      title: 'Help center',
    },
  ],
  onSearch: () => {},
  path: '/dashboards/revenue-overveiw',
}

const ErrorPages1 = ({ brand, homeHref, links, onSearch, path }: ErrorPages1Props) => {
  const id = useId()
  const [query, setQuery] = useState('')

  const search = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (query.trim()) onSearch?.(query.trim())
  }

  return (
    <ErrorPageLayout
      brand={brand}
      code='404'
      title='Page not found'
      description={
        path ? (
          <>
            Nothing lives at{' '}
            <code className='text-foreground font-mono text-sm break-all'>{path}</code>.
            It may have moved, or the link has a typo.
          </>
        ) : (
          'The page may have moved, or the link has a typo.'
        )
      }
    >
      {onSearch && (
        <form method='post' role='search' onSubmit={search} className='flex gap-2'>
          <label htmlFor={`${id}-search`} className='sr-only'>
            Search dashboards and reports
          </label>
          <Input
            id={`${id}-search`}
            type='search'
            placeholder='Search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
          <Button type='submit' variant='outline'>
            Search
          </Button>
        </form>
      )}
      <ul className='flex flex-col divide-y border-y'>
        {links.map((link) => (
          <li key={link.title}>
            <a
              href={link.href}
              className='hover:bg-muted focus-visible:ring-ring/50 -mx-2 flex items-center gap-3 rounded-md px-2 py-2.5 outline-none focus-visible:ring-3 focus-visible:ring-inset'
            >
              <span aria-hidden className='text-muted-foreground shrink-0 [&_svg]:size-4'>
                {link.icon}
              </span>
              <span className='flex min-w-0 flex-1 flex-col'>
                <span className='text-sm font-medium'>{link.title}</span>
                <span className='text-muted-foreground truncate text-xs'>
                  {link.description}
                </span>
              </span>
              <ChevronRightIcon
                aria-hidden
                className='text-muted-foreground size-4 shrink-0'
              />
            </a>
          </li>
        ))}
      </ul>
      <div className='flex flex-wrap gap-2'>
        <a href={homeHref} className={buttonVariants()}>
          Go to dashboards
          <ArrowRightIcon
            data-icon='inline-end'
          />
        </a>
        <Button variant='ghost' onClick={() => window.history.back()}>
          <ArrowLeftIcon
            data-icon='inline-start'
          />
          Go back
        </Button>
      </div>
    </ErrorPageLayout>
  )
}

export {
  ErrorPages1,
  exampleProps as errorPages1ExampleProps,
  type ErrorPageLink,
  type ErrorPages1Props,
}
