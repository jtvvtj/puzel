import * as SecureStore from 'expo-secure-store'

export const leerSesion = () => SecureStore.getItemAsync('sesion')
export const guardarSesion = (t: string) => SecureStore.setItemAsync('sesion', t)
