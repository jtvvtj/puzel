import { useState } from 'react'
import { HelperText, TextInput } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export type PaperTextInputProps = {
  label?: string
  placeholder?: string
  mode?: 'flat' | 'outlined'
  helper?: string
  secure?: boolean
  disabled?: boolean
  error?: boolean
}

/** Campo de texto MD3 (flat u outlined) con etiqueta flotante y texto de ayuda. */
export function PaperTextInput({
  label = 'Correo electrónico',
  placeholder = 'nombre@correo.com',
  mode = 'outlined',
  helper = 'Te enviaremos el recibo a este correo.',
  secure = false,
  disabled = false,
  error = false,
}: PaperTextInputProps) {
  const [value, setValue] = useState('')
  const [hidden, setHidden] = useState(true)
  return (
    <PaperRoot>
      <TextInput
        label={label}
        placeholder={placeholder}
        mode={mode}
        value={value}
        onChangeText={setValue}
        disabled={disabled}
        error={error}
        secureTextEntry={secure && hidden}
        right={secure ? <TextInput.Icon icon={hidden ? 'eye' : 'eye-off'} onPress={() => setHidden((h) => !h)} /> : undefined}
      />
      {helper ? <HelperText type={error ? 'error' : 'info'}>{helper}</HelperText> : null}
    </PaperRoot>
  )
}
