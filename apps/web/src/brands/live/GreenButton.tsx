import type { ButtonHTMLAttributes } from 'react'
import { BaseButton } from '../../shared/ui/BaseButton'

export function GreenButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <BaseButton tone="live" {...props} />
}
