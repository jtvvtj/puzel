import { View } from 'react-native-web'
import { Popover, PopoverArrow, PopoverBody, PopoverCloseButton, PopoverContent, PopoverFooter, PopoverHeader, PopoverTitle } from '@reg/gluestack/popover/popover'
import { Button } from '@reg/gluestack/button/button'

export default function PopoverDemo() {
  return (
    <View style={{ width: 340, height: 320, alignItems: 'center', paddingTop: 12 }}>
      <Popover
        defaultIsOpen
        placement="bottom"
        style={{ alignSelf: 'center' }}
        trigger={({ onPress }) => (
          <Button variant="outline" onPress={onPress}>
            Nuevo panel
          </Button>
        )}
      >
        <PopoverContent width={300}>
          <PopoverArrow />
          <PopoverHeader>
            <PopoverTitle>Presentamos los paneles</PopoverTitle>
            <PopoverCloseButton />
          </PopoverHeader>
          <PopoverBody>
            Organiza tus métricas en paneles personalizados y compártelos con tu equipo. Puedes crear hasta 10 paneles en el plan gratuito.
          </PopoverBody>
          <PopoverFooter>
            <Button size="sm" variant="ghost">Más tarde</Button>
            <Button size="sm">Probar ahora</Button>
          </PopoverFooter>
        </PopoverContent>
      </Popover>
    </View>
  )
}
