import FileUpload, { type UploadProvider } from './file-upload'

// proveedor simulado: no hay red en el libro, así que "sube" con una espera corta
const demoProvider: UploadProvider = {
  name: 'demo',
  uploadFile: async (file) => {
    await new Promise((r) => setTimeout(r, 600))
    return { success: true, data: { url: `https://ejemplo.cl/archivos/${encodeURIComponent(file.name)}` } }
  },
}

export default function FileUploadDemo() {
  return (
    <div className="w-full max-w-xl p-4">
      <FileUpload
        provider={demoProvider}
        title="Sube tus documentos"
        description="PDF, PNG o JPG de hasta 5 MB"
        acceptedTypes={['application/pdf', 'image/png', 'image/jpeg']}
        maxFileSize={5}
        maxFiles={5}
        multiple
      />
    </div>
  )
}
