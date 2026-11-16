import { Faq5 } from '@reg/watermelon/faq-5/faq-5';

export default function Demo() {
  return (
    <Faq5
      categories={[
        {
          title: 'Cuenta y facturación',
          description: 'Todo sobre tu suscripción, pagos y facturas.',
          items: [
            {
              question: '¿Puedo cambiar de plan en cualquier momento?',
              answer: 'Sí. Los cambios se aplican de inmediato y prorrateamos la diferencia en tu próxima factura.',
            },
            {
              question: '¿Qué métodos de pago aceptan?',
              answer: 'Aceptamos tarjetas de crédito y débito, transferencia bancaria y PayPal.',
            },
            {
              question: '¿Cómo descargo mis facturas?',
              answer: 'Desde Configuración → Facturación puedes descargar todas tus facturas en PDF.',
            },
          ],
        },
        {
          title: 'Seguridad y privacidad',
          description: 'Cómo protegemos tus datos.',
          items: [
            {
              question: '¿Dónde se almacenan mis datos?',
              answer: 'En centros de datos certificados en la Unión Europea, cifrados en reposo y en tránsito.',
            },
            {
              question: '¿Ofrecen autenticación de dos factores?',
              answer: 'Sí, puedes activarla con una app de autenticación o con llaves de seguridad físicas.',
            },
          ],
        },
      ]}
    />
  );
}
