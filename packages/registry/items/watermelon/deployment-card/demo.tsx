import { DeploymentCard } from '@reg/watermelon/deployment-card/deployment-card'

export default function Demo() {
  return (
    <DeploymentCard
      data={{
        id: 'dpl_8fK2mQ',
        environment: 'Producción',
        status: 'Building',
        createdTime: 'Hace 2 min',
        createdBy: { name: 'Camila Rojas', avatar: 'https://i.pravatar.cc/80?img=47' },
        duration: '0s',
        lastActive: 'Ahora',
        domains: ['tienda-andes.cl', 'www.tienda-andes.cl'],
        branch: 'main',
        commitMessage: 'feat: nuevo checkout con pago en cuotas',
        commitHash: 'a3f9c21',
        steps: [
          { id: 'clone', label: 'Clonar repositorio', status: 'success', progress: 1, duration: '2s' },
          { id: 'install', label: 'Instalar dependencias', status: 'success', progress: 1, duration: '14s', warnings: 2 },
          { id: 'build', label: 'Compilar', status: 'loading', progress: 0.35, duration: '4s' },
          { id: 'deploy', label: 'Desplegar', status: 'pending', progress: 0, duration: '—' },
        ],
      }}
    />
  )
}
