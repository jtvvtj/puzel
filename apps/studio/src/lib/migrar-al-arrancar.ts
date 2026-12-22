// va primero en main.tsx: las preferencias de antes de llamarse Puzel se pasan antes de que nada las lea
import { migrarAlmacenamiento } from './claves-viejas'

migrarAlmacenamiento()
