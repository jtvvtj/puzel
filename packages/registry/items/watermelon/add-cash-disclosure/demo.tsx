import { AddCashDisclosure } from '@reg/watermelon/add-cash-disclosure/add-cash-disclosure'

export default function Demo() {
  return (
    <AddCashDisclosure
      initialBalance={1284.5}
      cards={[
        { id: 'visa-4242', last4: '4242', brand: 'VISA', isDefault: true },
        { id: 'mc-8810', last4: '8810', brand: 'MASTERCARD' },
      ]}
      presets={[50, 100, 250, 500]}
      onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1500))}
    />
  )
}
