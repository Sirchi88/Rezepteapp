import { useLayoutEffect, useRef, type TextareaHTMLAttributes } from 'react'
import { TextArea } from './ui'

export function AutoTextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement> & { ai?: boolean; minRows?: number }) {
  const { minRows = 2, ...rest } = props
  const ref = useRef<HTMLTextAreaElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${el.scrollHeight + 3}px`
  }, [props.value])
  return <TextArea ref={ref} rows={minRows} {...rest} />
}
