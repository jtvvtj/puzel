import { View } from 'react-native-web'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@reg/rn-reusables/tabs/tabs'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@reg/rn-reusables/card/card'
import { Input } from '@reg/rn-reusables/input/input'
import { Label } from '@reg/rn-reusables/label/label'
import { Button } from '@reg/rn-reusables/button/button'

export default function TabsDemo() {
  return (
    <Tabs defaultValue="cuenta" style={{ maxWidth: 380 }}>
      <TabsList>
        <TabsTrigger value="cuenta">Cuenta</TabsTrigger>
        <TabsTrigger value="clave">Contraseña</TabsTrigger>
      </TabsList>
      <TabsContent value="cuenta">
        <Card>
          <CardHeader>
            <CardTitle>Tu cuenta</CardTitle>
            <CardDescription>Actualiza tu nombre público.</CardDescription>
          </CardHeader>
          <CardContent style={{ gap: 8 }}>
            <Label>Nombre</Label>
            <Input defaultValue="Camila Vera" />
            <Button style={{ marginTop: 8 }}>Guardar cambios</Button>
          </CardContent>
        </Card>
      </TabsContent>
      <TabsContent value="clave">
        <Card>
          <CardHeader>
            <CardTitle>Contraseña</CardTitle>
            <CardDescription>Usa al menos 8 caracteres.</CardDescription>
          </CardHeader>
          <CardContent style={{ gap: 8 }}>
            <Input placeholder="Contraseña actual" secureTextEntry />
            <Input placeholder="Nueva contraseña" secureTextEntry />
            <Button style={{ marginTop: 8 }}>Actualizar</Button>
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  )
}
