export type Status = 'orcamento' | 'aprovado' | 'agendado' | 'em_andamento' | 'concluido' | 'cancelado'
export type FormaPagamento = 'pix' | 'cartao_credito' | 'cartao_debito' | 'boleto' | 'dinheiro'

export interface Cliente {
  id: string
  nome: string
  telefone: string
  email: string | null
  endereco: string
  created_at: string
}

export interface Tecnico {
  id: string
  nome: string
  telefone: string
  especialidade: string
}

export interface Produto {
  id: string
  nome: string
  categoria: string
  preco_unitario: number
  descricao: string | null
}

/** Linha da view vw_pedidos: pedido já com cliente, técnico e resumo dos itens. */
export interface Pedido {
  id: string
  numero: number
  status: Status
  valor_total: number
  forma_pagamento: FormaPagamento
  observacoes: string | null
  data_instalacao: string | null
  concluido_em: string | null
  created_at: string
  cliente_id: string
  cliente_nome: string
  cliente_telefone: string
  cliente_email: string | null
  cliente_endereco: string
  tecnico_id: string | null
  tecnico_nome: string | null
  itens_resumo: string | null
}

export interface ItemPedido {
  id: string
  quantidade: number
  preco_unitario: number
  subtotal: number
  produtos: { nome: string }
}

export interface HistoricoStatus {
  id: string
  status_anterior: Status | null
  status_novo: Status
  alterado_em: string
}

export interface Indicadores {
  pedidos_mes: number
  faturado_mes: number
  faturado_total: number
  a_receber: number
  aguardando_agendamento: number
}
