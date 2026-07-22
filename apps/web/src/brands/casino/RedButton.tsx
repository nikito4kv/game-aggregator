import type { ButtonHTMLAttributes } from 'react'
import { BaseButton } from '../../shared/ui/BaseButton'

export function RedButton(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <BaseButton tone="casino" {...props} />
}
