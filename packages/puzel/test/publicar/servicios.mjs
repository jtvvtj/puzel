import { createServer } from 'node:http'
const correos = [], cobros = []
createServer(async (q, r) => { let t = ''; for await (const x of q) t += x; const j = t ? JSON.parse(t) : {}; const s = (c, o) => r.writeHead(c, { 'content-type': 'application/json' }).end(JSON.stringify(o))
  if (q.url === '/correo') { correos.push(j); return s(202, {}) }
  if (q.url === '/correos') return s(200, correos)
  if (q.url === '/todos') return s(200, cobros)
  if (q.url === '/cobros') { const c = { id: 'cob_' + cobros.length + Date.now(), url: 'http://x/p', estado: 'pendiente', ...j }; cobros.push(c); return s(201, c) }
  const c = cobros.find((x) => q.url.endsWith(x.id)); return c ? s(200, c) : s(201, {}) }).listen(9000)
