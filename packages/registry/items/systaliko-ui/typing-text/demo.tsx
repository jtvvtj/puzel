import { TypingText } from './typing-text';

export default function TypingTextDemo() {
  return (
    <h2 className="max-w-xl text-center text-3xl font-semibold tracking-tight">
      <TypingText text="Diseña, prueba y publica tus componentes en minutos." speed={45} />
    </h2>
  );
}
