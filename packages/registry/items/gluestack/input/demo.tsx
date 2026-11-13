import { useState } from 'react'
import { View } from 'react-native-web'
import { Input, InputField, InputIcon, InputSlot } from '@reg/gluestack/input/input'
import { Text } from '@reg/gluestack/text/text'

export default function InputDemo() {
  const [show, setShow] = useState(false)
  return (
    <View style={{ gap: 12, width: 320 }}>
      <Input placeholder="tu@correo.cl" />
      <Input>
        <InputSlot><InputIcon as="⌕" /></InputSlot>
        <InputField placeholder="Buscar productos…" />
      </Input>
      <Input>
        <InputField type={show ? 'text' : 'password'} defaultValue="secreto123" />
        <InputSlot onPress={() => setShow(!show)}>
          <Text size="xs" bold>{show ? 'Ocultar' : 'Mostrar'}</Text>
        </InputSlot>
      </Input>
      <Input variant="rounded" placeholder="Variante redondeada" />
      <Input variant="underlined" placeholder="Variante subrayada" />
      <Input isInvalid placeholder="Campo con error" />
    </View>
  )
}
