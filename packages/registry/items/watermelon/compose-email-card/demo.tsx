import { ComposeEmailCard } from '@reg/watermelon/compose-email-card/compose-email-card'

export default function Demo() {
  return (
    <ComposeEmailCard
      data={{
        from: { id: 'u1', name: 'Camila Rojas', avatar: 'https://i.pravatar.cc/80?img=47', email: 'camila@empresa.cl' },
        to: [
          { id: 'u2', name: 'Matías González', avatar: 'https://i.pravatar.cc/80?img=12', email: 'matias@cliente.cl' },
          { id: 'u3', name: 'Valentina Muñoz', avatar: 'https://i.pravatar.cc/80?img=32', email: 'valentina@cliente.cl' },
        ],
        subject: 'Propuesta de rediseño — Q1 2027',
        body: 'Hola Matías y Valentina,\n\nLes adjunto la propuesta de rediseño del portal de clientes junto con el cronograma estimado. El presupuesto total es de $18.500.000 CLP.\n\nQuedo atenta a sus comentarios.\n\nSaludos,\nCamila',
        attachments: [
          { id: 'f1', name: 'Propuesta-rediseño.pdf', type: 'application/pdf', size: '2,4 MB', icon: 'PDF' },
          { id: 'f2', name: 'Maqueta-inicio.png', type: 'image/png', size: '860 KB', icon: 'IMAGE' },
        ],
      }}
      onSend={() => {}}
      onClose={() => {}}
    />
  )
}
