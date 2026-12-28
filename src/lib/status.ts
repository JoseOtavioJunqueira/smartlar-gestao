import type { FormaPagamento, Status } from './tipos'

export const STATUS: Record<Status, { nome: string; cor: string }> = {
  orcamento: { nome: 'Orçamento', cor: 'bg-amber-100 text-amber-800' },
  aprovado: { nome: 'Aprovado', cor: 'bg-sky-100 text-sky-800' },
  agendado: { nome: 'Agendado', cor: 'bg-violet-100 text-violet-800' },
  em_andamento: { nome: 'Em andamento', cor: 'bg-orange-100 text-orange-800' },
  concluido: { nome: 'Concluído', cor: 'bg-emerald-100 text-emerald-800' },
  cancelado: { nome: 'Cancelado', cor: 'bg-slate-200 text-slate-600' },
}

/**
 * Espelha a regra do banco só para decidir quais botões mostrar.
 * Quem garante o fluxo é o trigger validar_status_pedido.
 */
export const TRANSICOES: Record<Status, { para: Status; acao: string }[]> = {
  orcamento: [
    { para: 'aprovado', acao: 'Aprovar' },
    { para: 'cancelado', acao: 'Cancelar pedido' },
  ],
  aprovado: [
    { para: 'agendado', acao: 'Agendar instalação' },
    { para: 'cancelado', acao: 'Cancelar pedido' },
  ],
  agendado: [{ para: 'em_andamento', acao: 'Iniciar' }],
  em_andamento: [{ para: 'concluido', acao: 'Concluir' }],
  concluido: [],
  cancelado: [],
}

export const PAGAMENTOS: Record<FormaPagamento, string> = {
  pix: 'Pix',
  cartao_credito: 'Cartão de crédito',
  cartao_debito: 'Cartão de débito',
  boleto: 'Boleto',
  dinheiro: 'Dinheiro',
}
