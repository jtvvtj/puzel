import { createRoot } from 'react-dom/client'
import { productos, foto } from './servicios.js'

const raiz = createRoot(document.getElementById('app'))
productos().then((lista) => raiz.render(<ul>{lista.map((p) => <li key={p.id}><img src={foto(p.foto)} alt="" />{p.nombre}</li>)}</ul>))
