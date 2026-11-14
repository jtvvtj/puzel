import { View } from 'react-native-web'
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuItemText,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuTrigger,
} from '@reg/rn-reusables/dropdown-menu/dropdown-menu'
import { Button } from '@reg/rn-reusables/button/button'

export default function DropdownMenuDemo() {
  return (
    <View style={{ height: 420, width: 300, paddingTop: 8, alignItems: 'center' }}>
      <DropdownMenu defaultOpen style={{ alignSelf: 'center' }}>
        <DropdownMenuTrigger>
          <Button variant="outline">Mi cuenta</Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          <DropdownMenuLabel>Mi cuenta</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem>
              <DropdownMenuItemText>Perfil</DropdownMenuItemText>
              <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <DropdownMenuItemText>Facturación</DropdownMenuItemText>
              <DropdownMenuShortcut>⌘B</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <DropdownMenuItemText>Ajustes</DropdownMenuItemText>
              <DropdownMenuShortcut>⌘S</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuCheckboxItem defaultChecked>Notificaciones</DropdownMenuCheckboxItem>
          <DropdownMenuSub label="Invitar usuarios">
            <DropdownMenuItem>Correo</DropdownMenuItem>
            <DropdownMenuItem>Mensaje</DropdownMenuItem>
          </DropdownMenuSub>
          <DropdownMenuItem disabled>API</DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">Cerrar sesión</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </View>
  )
}
