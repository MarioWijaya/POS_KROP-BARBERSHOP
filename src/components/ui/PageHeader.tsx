import type { ReactNode } from 'react'

type Props = {
  title?: string
  description?: string
  actions?: ReactNode
}

export function PageHeader({ title, description, actions }: Props) {
  if (!title && !description && !actions) return null

  return (
    <div className="mb-4 flex flex-wrap items-start justify-between gap-3 md:mb-5">
      <div>
        {title ? (
          <h1 className="text-2xl font-bold tracking-tight text-krop-ink">{title}</h1>
        ) : null}
        {description ? (
          <p
            className={
              title
                ? 'mt-1.5 text-sm text-neutral-600'
                : 'text-sm text-neutral-600 md:text-[15px]'
            }
          >
            {description}
          </p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  )
}