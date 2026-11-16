import { View } from 'react-native-web'
import { Menu, MenuItem, MenuItemLabel, MenuSeparator } from '@reg/gluestack/menu/menu'
import { Icon } from '@reg/gluestack/icon/icon'
import { Button } from '@reg/gluestack/button/button'
import { useGsTheme } from '@reg/gluestack/box/tokens'

export default function MenuDemo() {
  const c = useGsTheme()
  return (
    <View style={{ width: 320, height: 340, alignItems: 'center', paddingTop: 12 }}>
      <Menu
        defaultIsOpen
        placement="bottom"
        width={230}
        style={{ alignSelf: 'center' }}
        trigger={({ onPress }) => (
          <Button variant="outline" onPress={onPress}>
            Opciones del proyecto
          </Button>
        )}
      >
        <MenuItem textValue="Añadir cuenta">
          <Icon name="add" size="sm" />
          <MenuItemLabel>Añadir cuenta</MenuItemLabel>
        </MenuItem>
        <MenuItem textValue="Comunidad">
          <Icon name="globe" size="sm" />
          <MenuItemLabel>Comunidad</MenuItemLabel>
        </MenuItem>
        <MenuItem textValue="Planes">
          <Icon name="star" size="sm" />
          <MenuItemLabel>Planes y precios</MenuItemLabel>
        </MenuItem>
        <MenuItem textValue="Ajustes" isDisabled>
          <Icon name="settings" size="sm" />
          <MenuItemLabel>Ajustes</MenuItemLabel>
        </MenuItem>
        <MenuSeparator />
        <MenuItem textValue="Eliminar">
          <Icon name="trash" size="sm" color={c.error} />
          <MenuItemLabel destructive>Eliminar proyecto</MenuItemLabel>
        </MenuItem>
      </Menu>
    </View>
  )
}
