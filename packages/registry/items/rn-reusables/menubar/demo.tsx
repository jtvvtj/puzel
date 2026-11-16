import { View } from 'react-native-web'
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarItemText,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarTrigger,
} from '@reg/rn-reusables/menubar/menubar'

export default function MenubarDemo() {
  return (
    <View style={{ height: 360, width: 340, alignItems: 'center', paddingTop: 8 }}>
      <Menubar defaultValue="archivo" style={{ alignSelf: 'center' }}>
        <MenubarMenu value="archivo">
          <MenubarTrigger>Archivo</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>
              <MenubarItemText>Nueva pestaña</MenubarItemText>
              <MenubarShortcut>⌘T</MenubarShortcut>
            </MenubarItem>
            <MenubarItem>
              <MenubarItemText>Nueva ventana</MenubarItemText>
              <MenubarShortcut>⌘N</MenubarShortcut>
            </MenubarItem>
            <MenubarItem disabled>Ventana privada</MenubarItem>
            <MenubarSeparator />
            <MenubarSub label="Compartir">
              <MenubarItem>Enviar por correo</MenubarItem>
              <MenubarItem>Copiar enlace</MenubarItem>
            </MenubarSub>
            <MenubarSeparator />
            <MenubarItem>
              <MenubarItemText>Imprimir…</MenubarItemText>
              <MenubarShortcut>⌘P</MenubarShortcut>
            </MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu value="editar">
          <MenubarTrigger>Editar</MenubarTrigger>
          <MenubarContent>
            <MenubarItem>
              <MenubarItemText>Deshacer</MenubarItemText>
              <MenubarShortcut>⌘Z</MenubarShortcut>
            </MenubarItem>
            <MenubarItem>
              <MenubarItemText>Rehacer</MenubarItemText>
              <MenubarShortcut>⇧⌘Z</MenubarShortcut>
            </MenubarItem>
            <MenubarSeparator />
            <MenubarItem>Cortar</MenubarItem>
            <MenubarItem>Copiar</MenubarItem>
            <MenubarItem>Pegar</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu value="ver">
          <MenubarTrigger>Ver</MenubarTrigger>
          <MenubarContent>
            <MenubarCheckboxItem>Mostrar marcadores</MenubarCheckboxItem>
            <MenubarCheckboxItem defaultChecked>Mostrar URL completas</MenubarCheckboxItem>
            <MenubarSeparator />
            <MenubarItem inset>Pantalla completa</MenubarItem>
          </MenubarContent>
        </MenubarMenu>
        <MenubarMenu value="perfiles">
          <MenubarTrigger>Perfiles</MenubarTrigger>
          <MenubarContent>
            <MenubarRadioGroup defaultValue="sofia">
              <MenubarRadioItem value="andres">Andrés</MenubarRadioItem>
              <MenubarRadioItem value="sofia">Sofía</MenubarRadioItem>
              <MenubarRadioItem value="lucas">Lucas</MenubarRadioItem>
            </MenubarRadioGroup>
          </MenubarContent>
        </MenubarMenu>
      </Menubar>
    </View>
  )
}
