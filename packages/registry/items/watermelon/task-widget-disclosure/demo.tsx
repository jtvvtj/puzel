import { TaskWidget, type TaskData } from '@reg/watermelon/task-widget-disclosure/task-widget-disclosure';

function avatar(initials: string, bg: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="26" font-weight="600" fill="#fff">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const data: TaskData = {
  title: 'Rediseño del checkout',
  progress: 60,
  completedCount: 3,
  totalCount: 5,
  priority: 'Alta',
  status: 'En progreso',
  subtasks: [
    { id: '1', title: 'Auditoría de la experiencia actual', completed: true },
    { id: '2', title: 'Wireframes del nuevo flujo', completed: true },
    { id: '3', title: 'Integrar Webpay y Mercado Pago', completed: true },
    { id: '4', title: 'Pruebas de usabilidad', completed: false },
    { id: '5', title: 'Lanzamiento gradual al 20 %', completed: false },
  ],
  assignees: [
    { name: 'Camila Rojas', avatar: avatar('CR', '#6366f1'), color: '#6366f1' },
    { name: 'Diego Muñoz', avatar: avatar('DM', '#f97316'), color: '#f97316' },
    { name: 'Valentina Soto', avatar: avatar('VS', '#10b981'), color: '#10b981' },
  ],
};

export default function Demo() {
  return (
    <div className="w-[440px] max-w-full">
      <TaskWidget data={data} />
    </div>
  );
}
