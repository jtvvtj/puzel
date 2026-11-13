import { View } from 'react-native-web'
import { Button, ButtonGroup, ButtonIcon, ButtonSpinner, ButtonText } from '@reg/gluestack/button/button'

export default function ButtonDemo() {
  return (
    <View style={{ gap: 14 }}>
      <ButtonGroup>
        <Button>Continuar</Button>
        <Button variant="secondary">Secundario</Button>
        <Button variant="outline">Contorno</Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button variant="ghost">Fantasma</Button>
        <Button variant="destructive">
          <ButtonIcon as="✕" />
          <ButtonText>Eliminar</ButtonText>
        </Button>
        <Button variant="link">Ver más</Button>
      </ButtonGroup>
      <ButtonGroup>
        <Button size="lg" color="#4f46e5">
          <ButtonText>Agregar al carrito</ButtonText>
          <ButtonIcon as="→" />
        </Button>
        <Button isDisabled>
          <ButtonSpinner />
          <ButtonText>Cargando…</ButtonText>
        </Button>
      </ButtonGroup>
    </View>
  )
}
