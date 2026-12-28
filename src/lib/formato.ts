const FUSO = 'America/Sao_Paulo'
const fmtMoeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })
const fmtData = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeZone: FUSO })
const fmtDataHora = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short', timeStyle: 'short', timeZone: FUSO })

export const moeda = (valor: number) => fmtMoeda.format(valor)
export const data = (iso: string) => fmtData.format(new Date(iso))
export const dataHora = (iso: string) => fmtDataHora.format(new Date(iso))

/** Só os dígitos, sem o +55 de números colados do WhatsApp. */
export function limparTelefone(texto: string) {
  const digitos = texto.replace(/\D/g, '')
  return digitos.length > 11 && digitos.startsWith('55') ? digitos.slice(2) : digitos
}

export const telefone = (digitos: string) => digitos.replace(/^(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3')

/** Minúsculas e sem acento, para "joao" encontrar "João". */
export const normalizar = (texto: string) =>
  texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim()

/** Aceita "1.234,56", "1234,56" e "1234.56". Devolve null se não for um valor válido. */
export function lerPreco(texto: string): number | null {
  const t = texto.trim()
  const limpo = t.includes(',') ? t.replace(/\./g, '').replace(',', '.') : t
  return /^\d{1,8}(\.\d{1,2})?$/.test(limpo) ? Number(limpo) : null
}

/** Busca de cliente por nome ou por qualquer trecho do telefone. */
export function combinaCliente(busca: string, nome: string, fone: string) {
  const digitos = busca.replace(/\D/g, '')
  const buscaTelefone = digitos !== '' && /^[\d\s()+-]+$/.test(busca)
  return buscaTelefone
    ? fone.includes(digitos) || fone.includes(limparTelefone(busca))
    : normalizar(nome).includes(normalizar(busca))
}
