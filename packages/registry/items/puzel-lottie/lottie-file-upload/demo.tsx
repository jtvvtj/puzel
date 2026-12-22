import { LottieFileUpload } from './lottie-file-upload'

export default function Demo() {
  return (
    <div className="w-full max-w-md">
      <h3 className="mb-1 text-sm font-semibold text-neutral-900 dark:text-white">Documentos del trámite</h3>
      <p className="mb-3 text-xs text-neutral-500 dark:text-neutral-400">Sube tu cédula por ambos lados y un comprobante de domicilio.</p>
      <LottieFileUpload hint="JPG, PNG o PDF · hasta 10 MB" />
    </div>
  )
}
