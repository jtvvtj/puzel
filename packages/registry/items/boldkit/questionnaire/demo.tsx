import { Questionnaire, type QuestionnaireQuestion } from '@reg/boldkit/questionnaire/questionnaire'

const questions: QuestionnaireQuestion[] = [
  {
    id: 'rol',
    type: 'single',
    title: '¿Cuál es tu rol en el equipo?',
    choices: [
      { value: 'diseno', label: 'Diseño', description: 'UI, UX, investigación' },
      { value: 'desarrollo', label: 'Desarrollo', description: 'Frontend, backend, móvil' },
      { value: 'producto', label: 'Producto', description: 'Estrategia y roadmap' },
    ],
    allowOther: true,
  },
  {
    id: 'herramientas',
    type: 'multiple',
    title: '¿Qué herramientas usas a diario?',
    min: 1,
    max: 3,
    choices: [
      { value: 'figma', label: 'Figma' },
      { value: 'vscode', label: 'VS Code' },
      { value: 'notion', label: 'Notion' },
      { value: 'linear', label: 'Linear' },
    ],
  },
  {
    id: 'comentario',
    type: 'text',
    title: '¿Algo más que quieras contarnos?',
    optional: true,
  },
]

export default function Demo() {
  return (
    <div className="w-[460px]">
      <Questionnaire questions={questions} submitLabel="Enviar respuestas" />
    </div>
  )
}
