import { TranscribeVoiceMessage } from '@reg/watermelon/transcribe-voice-message/transcribe-voice-message';

export default function Demo() {
  return (
    <TranscribeVoiceMessage
      duration={14}
      transcription="Hola equipo, les cuento que ya cerramos la reunión con el cliente. Aprobaron el presupuesto de doce millones y quieren partir el lunes con la primera etapa del proyecto."
    />
  );
}
