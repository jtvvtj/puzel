/**
 * Sustituto web de `@react-native-vector-icons/material-design-icons` para react-native-paper
 * (alias en vite.config.ts). Paper intenta cargar ese paquete con `require()` para sus íconos
 * internos (casillas del Checkbox, cierre del Chip, lupa del Searchbar, paginación del DataTable…);
 * aquí se dibujan con lucide-react usando el mismo renderer que el item `rn-paper/provider`.
 */
export { PaperIcon as default } from '@reg/rn-paper/provider/paper-icon'
