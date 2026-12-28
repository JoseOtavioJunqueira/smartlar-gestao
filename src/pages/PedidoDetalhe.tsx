import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router'
import ModalAgendar from '../components/ModalAgendar'
import { Carregando, Erro, Etiqueta, Titulo } from '../components/ui'
import { mudarStatus, useConsulta } from '../lib/dados'
import { dataHora, moeda, telefone } from '../lib/formato'
import { PAGAMENTOS, STATUS, TRANSICOES } from '../lib/status'
import { supabase } from '../lib/supabase'
import type { HistoricoStatus, ItemPedido, Pedido, Status } from '../lib/tipos'

export default function PedidoDetalhe() {
  const { id = '' } = useParams()
  const pedido = useConsulta(useCallback(() => supabase.from('vw_pedidos').select('*').eq('id', id).single<Pedido>(), [id]))
  const itens = useConsulta(useCallback(
    () => supabase.from('itens_pedido').select('id, quantidade, preco_unitario, subtotal, produtos(nome)').eq('pedido_id', id).order('created_at').returns<ItemPedido[]>(),
    [id],
  ))
  const historico = useConsulta(useCallback(
    () => supabase.from('historico_status').select('*').eq('pedido_id', id).order('alterado_em').returns<HistoricoStatus[]>(),
    [id],
  ))
  const [agendando, setAgendando] = useState(false)
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  const falha = pedido.erro ?? itens.erro ?? historico.erro
  if (falha) return <Erro>{falha}</Erro>
  if (!pedido.dados || !itens.dados || !historico.dados) return <Carregando />
  const p = pedido.dados

  function atualizar() {
    pedido.recarregar()
    historico.recarregar()
  }

  async function avancar(novo: Status) {
    if (novo === 'agendado') return setAgendando(true)
    if (novo === 'cancelado' && !confirm(`Cancelar o pedido #${p.numero}? Isso não pode ser desfeito.`)) return
    setSalvando(true)
    setErro(await mudarStatus(p.id, p.status, novo))
    setSalvando(false)
    atualizar()
  }

  return (
    <>
      <Link to="/pedidos" className="text-sm text-teal-700 hover:underline">← Pedidos</Link>
      <Titulo
        acao={
          <div className="flex gap-2">
            {TRANSICOES[p.status].map(({ para, acao }) => (
              <button key={para} disabled={salvando} className={para === 'cancelado' ? 'btn-perigo' : 'btn-primario'} onClick={() => avancar(para)}>{acao}</button>
            ))}
          </div>
        }
      >
        Pedido #{p.numero} <Etiqueta status={p.status} />
      </Titulo>
      <Erro>{erro}</Erro>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="cartao text-sm">
          <h2 className="mb-2 text-base font-semibold">Cliente</h2>
          <p className="font-medium">{p.cliente_nome}</p>
          <p>{telefone(p.cliente_telefone)}</p>
          {p.cliente_email && <p>{p.cliente_email}</p>}
          <p className="text-slate-500">{p.cliente_endereco}</p>
        </section>
        <section className="cartao text-sm">
          <h2 className="mb-2 text-base font-semibold">Instalação e pagamento</h2>
          <p>Técnico: {p.tecnico_nome ?? 'a definir'}</p>
          <p>Instalação: {p.data_instalacao ? dataHora(p.data_instalacao) : 'a definir'}</p>
          <p>Pagamento: {PAGAMENTOS[p.forma_pagamento]}</p>
          <p>Criado em: {dataHora(p.created_at)}</p>
          {p.concluido_em && <p>Concluído em: {dataHora(p.concluido_em)}</p>}
        </section>
      </div>

      <section className="cartao my-4 overflow-x-auto">
        <h2 className="mb-2 font-semibold">Itens</h2>
        <table className="tabela">
          <thead><tr><th>Produto</th><th>Qtd.</th><th>Preço</th><th>Subtotal</th></tr></thead>
          <tbody>
            {itens.dados.map((i) => (
              <tr key={i.id}>
                <td>{i.produtos.nome}</td><td>{i.quantidade}</td><td>{moeda(i.preco_unitario)}</td><td>{moeda(i.subtotal)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-right text-lg font-semibold">Total: <span data-testid="total">{moeda(p.valor_total)}</span></p>
        {p.observacoes && <p className="mt-3 text-sm"><strong>Observações:</strong> {p.observacoes}</p>}
      </section>

      <section className="cartao text-sm">
        <h2 className="mb-2 text-base font-semibold">Histórico</h2>
        <ol className="space-y-1" data-testid="historico">
          {historico.dados.map((h) => (
            <li key={h.id}>
              <span className="text-slate-500">{dataHora(h.alterado_em)}</span>{' — '}
              {h.status_anterior ? `${STATUS[h.status_anterior].nome} → ${STATUS[h.status_novo].nome}` : 'Orçamento criado'}
            </li>
          ))}
        </ol>
      </section>

      {agendando && <ModalAgendar pedido={p} aoFechar={() => setAgendando(false)} aoSalvar={() => { setAgendando(false); setErro(null); atualizar() }} />}
    </>
  )
}
