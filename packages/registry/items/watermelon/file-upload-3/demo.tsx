import { useState } from 'react';
import { FileUploadArea, type FileEntry } from '@reg/watermelon/file-upload-3/file-upload-3';

function mockFile(name: string, sizeKB: number, type: string): File {
  return new File([new Uint8Array(sizeKB * 1024)], name, { type });
}

const initialFiles: FileEntry[] = [
  { id: '1', file: mockFile('contrato-arriendo-2026.pdf', 842, 'application/pdf'), progress: 100, state: 'completed' },
  { id: '2', file: mockFile('foto-fachada.jpg', 2310, 'image/jpeg'), progress: 64, state: 'uploading' },
  { id: '3', file: mockFile('respaldo-proyecto.zip', 15400, 'application/zip'), progress: 0, state: 'failed', error: 'El archivo supera los 10 MB' },
];

export default function Demo() {
  const [files, setFiles] = useState<FileEntry[]>(initialFiles);

  const handleSelect = (selected: File[]) => {
    setFiles((prev) => [
      ...prev,
      ...selected.map((file) => ({
        id: `${Date.now()}-${file.name}`,
        file,
        progress: 100,
        state: 'completed' as const,
      })),
    ]);
  };

  return (
    <div className="w-[460px] max-w-full">
      <FileUploadArea
        title="Biblioteca de archivos"
        description="Sube y administra los archivos de tu proyecto."
        files={files}
        onFilesSelect={handleSelect}
        onFileRemove={(id) => setFiles((prev) => prev.filter((f) => f.id !== id))}
      />
    </div>
  );
}
