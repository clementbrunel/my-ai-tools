import type { ReactNode, Ref } from 'react'

interface DetailsProps {
  title: string
  children: ReactNode
  ref?: Ref<HTMLDetailsElement>
}

export const Details = ({ title, children, ref }: DetailsProps) => (
  <details ref={ref}>
    <summary>{title}</summary>
    {children}
  </details>
)
