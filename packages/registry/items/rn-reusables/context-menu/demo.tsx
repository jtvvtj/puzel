import { View } from 'react-native-web'
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuItemText,
  ContextMenuLabel,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuTrigger,
} from '@reg/rn-reusables/context-menu/context-menu'
import { Text } from '@reg/rn-reusables/text/text'
import { useRnTheme } from '@reg/rn-reusables/text/theme'

export default function ContextMenuDemo() {
  const c = useRnTheme()
  return (
    <View style={{ height: 440, width: 320, alignItems: 'center', paddingTop: 8 }}>
      <ContextMenu defaultOpen style={{ alignSelf: 'center' }}>
        <ContextMenuTrigger
          style={{ width: 300, height: 130, borderRadius: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: c.border, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text variant="muted" style={{ fontSize: 14, textAlign: 'center' }}>Clic derecho o mantén presionado aquí</Text>
        </ContextMenuTrigger>
        <ContextMenuContent width={240} align="center">
          <ContextMenuItem>
            <ContextMenuItemText>Atrás</ContextMenuItemText>
            <ContextMenuShortcut>⌘[</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem disabled>
            <ContextMenuItemText>Adelante</ContextMenuItemText>
            <ContextMenuShortcut>⌘]</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuItem>
            <ContextMenuItemText>Recargar</ContextMenuItemText>
            <ContextMenuShortcut>⌘R</ContextMenuShortcut>
          </ContextMenuItem>
          <ContextMenuSeparator />
          <ContextMenuCheckboxItem defaultChecked>Mostrar marcadores</ContextMenuCheckboxItem>
          <ContextMenuCheckboxItem>Mostrar URL completas</ContextMenuCheckboxItem>
          <ContextMenuSeparator />
          <ContextMenuLabel inset>Personas</ContextMenuLabel>
          <ContextMenuRadioGroup defaultValue="camila">
            <ContextMenuRadioItem value="camila">Camila Rojas</ContextMenuRadioItem>
            <ContextMenuRadioItem value="diego">Diego Fuentes</ContextMenuRadioItem>
          </ContextMenuRadioGroup>
        </ContextMenuContent>
      </ContextMenu>
    </View>
  )
}
