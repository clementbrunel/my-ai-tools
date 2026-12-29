import type { ComponentProps } from 'react'

export const TextSetting = ({ id, label, ...input }: ComponentProps<'input'> & { id: string; label: string }) => (
  <fieldset>
    <legend>
      <label htmlFor={id}>{label}</label>
    </legend>
    <input type="text" id={id} {...input} />
  </fieldset>
)
