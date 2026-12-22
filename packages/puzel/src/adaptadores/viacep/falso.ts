/**
 * ViaCEP de mentira sobre el arnés, con la forma de las respuestas JSON de https://viacep.com.br/ (los mismos campos y
 * `{ "erro": "true" }` para un CEP que no existe).
 */
import type { Servicios } from '../../comprobar/arnes'

const SE = { cep: '01001-000', logradouro: 'Praça da Sé', complemento: 'lado ímpar', unidade: '', bairro: 'Sé', localidade: 'São Paulo', uf: 'SP', estado: 'São Paulo', regiao: 'Sudeste', ibge: '3550308', gia: '1004', ddd: '11', siafi: '7107' }
const DOMINGOS = [
  { cep: '91420-270', logradouro: 'Rua Domingos José Poli', complemento: '', unidade: '', bairro: 'Bom Jesus', localidade: 'Porto Alegre', uf: 'RS', estado: 'Rio Grande do Sul', regiao: 'Sul', ibge: '4314902', gia: '', ddd: '51', siafi: '8801' },
  { cep: '91040-000', logradouro: 'Rua Domingos Rubbo', complemento: '', unidade: '', bairro: 'Cristo Redentor', localidade: 'Porto Alegre', uf: 'RS', estado: 'Rio Grande do Sul', regiao: 'Sul', ibge: '4314902', gia: '', ddd: '51', siafi: '8801' },
]

export function montarFalso(s: Servicios) {
  s.extra['GET /ws'] = (_c: unknown, ruta: string) => {
    const p = ruta.split('?')[0]!.split('/').filter(Boolean).map(decodeURIComponent)
    if (p.length === 3) return p[1] === '01001000' ? SE : { erro: 'true' }
    if (p.length === 5 && p[1] === 'RS' && p[2] === 'Porto Alegre') return DOMINGOS.filter((d) => d.logradouro.includes(p[3]!))
    return []
  }
  return { env: { VIACEP_URL: s.url, VIACEP_CACHE_MINUTOS: '0' } }
}
