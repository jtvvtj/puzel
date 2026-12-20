// Lo que Next.js le agregaba a fetch(): aquí no hace nada, pero el código original lo escribe.
interface RequestInit { next?: { revalidate?: number | false; tags?: string[] } }
