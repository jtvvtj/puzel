import { View } from 'react-native-web'
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@reg/rn-reusables/card/card'
import { Button } from '@reg/rn-reusables/button/button'
import { Text } from '@reg/rn-reusables/text/text'

export default function CardDemo() {
  return (
    <Card style={{ width: '100%', maxWidth: 360 }}>
      <CardHeader>
        <CardTitle>Plan Pro</CardTitle>
        <CardDescription>Todo lo que necesitas para lanzar tu app.</CardDescription>
      </CardHeader>
      <CardContent>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
          <Text variant="h3">$9.990</Text>
          <Text variant="muted">/ mes</Text>
        </View>
        <View style={{ gap: 6, marginTop: 12 }}>
          {['Proyectos ilimitados', 'Sincronización en la nube', 'Soporte prioritario'].map((f) => (
            <Text key={f} variant="small">✓  {f}</Text>
          ))}
        </View>
      </CardContent>
      <CardFooter>
        <Button style={{ flex: 1 }}>Suscribirme</Button>
      </CardFooter>
    </Card>
  )
}
