import {
  createContext,
  useContext,
  type ButtonHTMLAttributes,
  type ComponentType,
  type ReactNode,
} from 'react'

export interface UiComponents {
  readonly Button: ComponentType<ButtonHTMLAttributes<HTMLButtonElement>>
}

const ComponentsContext = createContext<UiComponents | null>(null)

export function ComponentsProvider({
  components,
  children,
}: {
  readonly components: UiComponents
  readonly children: ReactNode
}) {
  return <ComponentsContext.Provider value={components}>{children}</ComponentsContext.Provider>
}

export function useComponents(): UiComponents {
  const components = useContext(ComponentsContext)
  if (components === null) throw new Error('useComponents must be used inside ComponentsProvider')
  return components
}
