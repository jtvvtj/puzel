import { SiSpotify, SiUber, SiNetflix } from 'react-icons/si';
import { FiShoppingBag } from 'react-icons/fi';
import { TransactionList, type Transaction } from '@reg/watermelon/transaction-list/transaction-list';

const transactions: Transaction[] = [
  {
    id: 'tx-1',
    icon: <SiSpotify className="size-5 text-[#1DB954]" />,
    name: 'Spotify',
    category: 'Suscripción',
    amount: '-$6.990',
    date: '14 nov 2026',
    time: '09:12',
    transactionId: 'TRX-82019344',
    paymentMethod: 'Tarjeta de crédito',
    cardNumber: '•••• 2041',
    cardType: 'Visa',
  },
  {
    id: 'tx-2',
    icon: <SiUber className="size-5" />,
    name: 'Uber',
    category: 'Transporte',
    amount: '-$8.450',
    date: '13 nov 2026',
    time: '22:47',
    transactionId: 'TRX-82011207',
    paymentMethod: 'Tarjeta de débito',
    cardNumber: '•••• 7788',
    cardType: 'Mastercard',
  },
  {
    id: 'tx-3',
    icon: <FiShoppingBag className="size-5 text-amber-500" />,
    name: 'Supermercado Líder',
    category: 'Compras',
    amount: '-$45.320',
    date: '12 nov 2026',
    time: '18:05',
    transactionId: 'TRX-81998530',
    paymentMethod: 'Tarjeta de débito',
    cardNumber: '•••• 7788',
    cardType: 'Mastercard',
  },
  {
    id: 'tx-4',
    icon: <SiNetflix className="size-5 text-[#E50914]" />,
    name: 'Netflix',
    category: 'Suscripción',
    amount: '-$10.990',
    date: '10 nov 2026',
    time: '07:30',
    transactionId: 'TRX-81972611',
    paymentMethod: 'Tarjeta de crédito',
    cardNumber: '•••• 2041',
    cardType: 'Visa',
  },
];

export default function Demo() {
  return <TransactionList transactions={transactions} />;
}
