import { View } from 'react-native-web'
import { Accordion } from '@reg/gluestack/accordion/accordion'

export default function AccordionDemo() {
  return (
    <View style={{ width: 340 }}>
      <Accordion
        type="multiple"
        defaultValue={['envio']}
        items={[
          { value: 'envio', title: 'Envío y entrega', content: 'Envío gratis en compras mayores a $50.000. Seguimiento en tiempo real desde la app.' },
          { value: 'cambios', title: 'Cambios y devoluciones', content: 'Tienes 30 días para solicitar un cambio desde “Mis pedidos”.' },
          { value: 'garantia', title: 'Garantía', content: 'Todos los productos tienen 12 meses de garantía del fabricante.' },
          { value: 'mayoristas', title: 'Ventas mayoristas', content: 'Próximamente.', isDisabled: true },
        ]}
      />
    </View>
  )
}
