import { EncryptedText } from "@reg/cnippet/encrypted-text/encrypted-text";

export default function EncryptedTextDemo() {
  return (
    <div className="p-8 text-center">
      <EncryptedText className="font-mono text-3xl font-semibold" revealDirection="ltr" speed={40}>
        Acceso concedido al sistema
      </EncryptedText>
    </div>
  );
}
