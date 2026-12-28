import { useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Carregando, Erro, Etiqueta, Titulo, Vazio } from '../components/ui'
import { useConsulta } from '../lib/dados'
import { combinaCliente, data, dataHora, moeda } from '../lib/formato'
import { STATUS } from '../lib/status'
import { supabase } from '../lib/supabase'
import type { Pedido, Status } from '../lib/tipos'

const buscarPedidos = () => supabase.from('vw_pedidos').select('*').order('numero', { ascending: false }).returns<Pedido[]>()

export default function Pedidos() {
  const { dados: pedidos, erro } = useConsulta(buscarPedidos)
  // Filtros na URL: o botão Voltar do navegador mantém a lista como estava.
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  // A busca também fica em estado local: a URL atualiza com atraso e engoliria letras digitadas rápido.
  const [busca, setBusca] = useState(params.get('busca') ?? '')

  function filtrar(chave: string, valor: string) {
    const novos = new URLSearchParams(params)
    if (valor) novos.set(chave, valor)
    else novos.delete(chave)
    setParams(novos, { replace: true })
  }

  const visiveis = pedidos?.filter((p) => (!status || p.status === status) && combinaCliente(busca, p.cliente_nome, p.cliente_telefone))

  return (
    <>
      <Titulo acao={<Link className="btn-primario" to="/pedidos/novo">Novo pedido</Link>}>Pedidos</Titulo>
      <div className="mb-4 flex flex-wrap gap-2">
        <input className="campo min-w-52 flex-1" type="search" aria-label="Buscar por cliente" placeholder="Buscar por cliente ou telefone" value={busca} onChange={(e) => { setBusca(e.target.value); filtrar('busca', e.target.value) }} />
        <select className="campo w-48" aria-label="Filtrar por status" value={status} onChange={(e) => filtrar('status', e.target.value)}>
          <option value="">Todos os status</option>
          {(Object.keys(STATUS) as Status[]).map((s) => <option key={s} value={s}>{STATUS[s].nome}</option>)}
        </select>
      </div>
      <Erro>{erro}</Erro>
      {!pedidos && !erro && <Carregando />}
      {visiveis?.length === 0 && <Vazio>Nenhum pedido encontrado.</Vazio>}
      {!!visiveis?.length && (
        <div className="cartao overflow-x-auto p-0">
          <table className="tabela">
            <thead><tr><th>Pedido</th><th>Cliente</th><th>Status</th><th>Valor</th><th>Criado em</th><th>Instalação</th></tr></thead>
            <tbody>
              {visiveis.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50">
                  <td><Link className="font-medium text-teal-700 hover:underline" to={`/pedidos/${p.id}`}>#{p.numero}</Link></td>
                  <td>{p.cliente_nome}</td>
                  <td><Etiqueta status={p.status} /></td>
                  <td>{moeda(p.valor_total)}</td>
                  <td>{data(p.created_at)}</td>
                  <td>{p.data_instalacao ? `${dataHora(p.data_instalacao)} · ${p.tecnico_nome}` : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
