import { useState } from 'react'
import { HelperText, TextInput } from 'react-native-paper'
import { PaperRoot } from '@reg/rn-paper/provider/provider'

export default function PaperTextInputDemo() {
  const [nombre, setNombre] = useState('Camila Rojas')
  const [correo, setCorreo] = useState('camila@correo')
  const [clave, setClave] = useState('')
  const [oculta, setOculta] = useState(true)
  const [monto, setMonto] = useState('25.000')
  const correoInvalido = !correo.includes('.')
  return (
    <PaperRoot style={{ gap: 8 }}>
      <TextInput label="Nombre" value={nombre} onChangeText={setNombre} left={<TextInput.Icon icon="account" />} />
      <TextInput label="Correo" mode="outlined" value={correo} onChangeText={setCorreo} error={correoInvalido} />
      <HelperText type="error" visible={correoInvalido}>
        El correo no parece válido.
      </HelperText>
      <TextInput
        label="Contraseña"
        mode="outlined"
        value={clave}
        onChangeText={setClave}
        secureTextEntry={oculta}
        right={<TextInput.Icon icon={oculta ? 'eye' : 'eye-off'} onPress={() => setOculta((o) => !o)} />}
      />
      <TextInput label="Monto" mode="outlined" keyboardType="numeric" value={monto} onChangeText={setMonto} left={<TextInput.Affix text="$" />} />
    </PaperRoot>
  )
}
