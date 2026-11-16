import { SiNotion, SiGithub, SiHubspot, SiStripe, SiMailchimp, SiJira, SiGooglesheets, SiFigma, SiTrello } from 'react-icons/si';
import { IntegrationsCard, type IntegrationItem } from '@reg/watermelon/integration-card/integration-card';

const items: IntegrationItem[] = [
  { id: 'notion', name: 'Notion', entities: 'PRODUCTIVITY · DOCS', description: 'Sincroniza páginas y bases de datos con tus flujos de trabajo.', tags: ['Marketplace'], triggers: 4, actions: 9, available: true, icon: <SiNotion className="size-5" /> },
  { id: 'github', name: 'GitHub', entities: 'DEVELOPMENT · CODE', description: 'Crea issues y recibe eventos de pull requests y despliegues.', tags: ['Third-party'], triggers: 12, actions: 7, available: true, icon: <SiGithub className="size-5" /> },
  { id: 'hubspot', name: 'HubSpot', entities: 'SALES · CRM', description: 'Mantén contactos y oportunidades al día automáticamente.', tags: ['Marketplace'], triggers: 6, actions: 11, available: true, icon: <SiHubspot className="size-5" /> },
  { id: 'stripe', name: 'Stripe', entities: 'SALES · PAYMENTS', description: 'Recibe notificaciones de pagos, reembolsos y suscripciones.', tags: ['Third-party'], triggers: 8, actions: 3, available: true, icon: <SiStripe className="size-5" /> },
  { id: 'mailchimp', name: 'Mailchimp', entities: 'MARKETING · EMAIL', description: 'Agrega suscriptores y lanza campañas desde tus eventos.', tags: ['Marketplace'], triggers: 3, actions: 5, available: false, icon: <SiMailchimp className="size-5" /> },
  { id: 'jira', name: 'Jira', entities: 'DEVELOPMENT · PROJECTS', description: 'Convierte solicitudes en tickets y sigue su avance.', tags: ['Internal'], triggers: 5, actions: 8, available: true, icon: <SiJira className="size-5" /> },
  { id: 'sheets', name: 'Google Sheets', entities: 'PRODUCTIVITY · DATA', description: 'Escribe filas nuevas y lee datos de tus planillas.', tags: ['Marketplace'], triggers: 2, actions: 6, available: true, icon: <SiGooglesheets className="size-5" /> },
  { id: 'figma', name: 'Figma', entities: 'DEVELOPMENT · DESIGN', description: 'Recibe comentarios y cambios de versión de tus archivos.', tags: ['Third-party'], triggers: 3, actions: 2, available: false, icon: <SiFigma className="size-5" /> },
  { id: 'trello', name: 'Trello', entities: 'PRODUCTIVITY · BOARDS', description: 'Mueve tarjetas y crea listas según el estado del proyecto.', tags: ['Internal'], triggers: 4, actions: 6, available: true, icon: <SiTrello className="size-5" /> },
];

export default function Demo() {
  return (
    <div className="w-[640px] max-w-full">
      <IntegrationsCard title="Integraciones" items={items} />
    </div>
  );
}
