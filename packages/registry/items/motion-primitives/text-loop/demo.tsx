import { TextLoop } from './text-loop';

export function TextLoopBasic() {
  return (
    <TextLoop className='font-mono text-sm'>
      <span>¿En qué te ayudo hoy?</span>
      <span>Genera un logo</span>
      <span>Crea un componente</span>
      <span>Dibuja un diagrama</span>
    </TextLoop>
  );
}

export default TextLoopBasic
