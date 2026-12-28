import { useCallback, useState } from 'react'
import { Link } from 'react-router'
import FormCliente from '../components/FormCliente'
import { Carregando, Erro, Etiqueta, Modal, Titulo, Vazio } from '../components/ui'
import { useConsulta } from '../lib/dados'
import { combinaCliente, data, moeda, telefone } from '../lib/formato'
import { supabase } from '../lib/supabase'
import type { Cliente, Pedido } from '../lib/tipos'

const buscarClientes = () => supabase.from('clientes').select('*').order('nome').returns<Cliente[]>()

export default function Clientes() {
  const { dados: clientes, erro, recarregar } = useConsulta(buscarClientes)
  const [busca, setBusca] = useState('')
  const [novo, setNovo] = useState(false)
  const [aberto, setAberto] = useState<string | null>(null)
  const visiveis = clientes?.filter((c) => combinaCliente(busca, c.nome, c.telefone))

  return (
    <>
      <Titulo acao={<button className="btn-primario" onClick={() => setNovo(true)}>Novo cliente</button>}>Clientes</Titulo>
      <input className="campo mb-4" type="search" aria-label="Buscar cliente" placeholder="Buscar por nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
      <Erro>{erro}</Erro>
      {!clientes && !erro && <Carregando />}
      {visiveis?.length === 0 && <Vazio>Nenhum cliente encontrado.</Vazio>}
      <ul className="space-y-2">
        {visiveis?.map((c) => (
          <li key={c.id} className="cartao p-0">
            <button className="w-full p-4 text-left hover:bg-slate-50" aria-expanded={aberto === c.id} onClick={() => setAberto(aberto === c.id ? null : c.id)}>
              <span className="font-medium">{c.nome}</span>
              <span className="ml-3 text-sm text-slate-500">{telefone(c.telefone)}{c.email && ` · ${c.email}`}</span>
              <span className="block text-sm text-slate-500">{c.endereco}</span>
            </button>
            {aberto === c.id && <PedidosDoCliente id={c.id} />}
          </li>
        ))}
      </ul>
      {novo && (
        <Modal titulo="Novo cliente" aoFechar={() => setNovo(false)}>
          <FormCliente aoSalvar={() => { setNovo(false); recarregar() }} />
        </Modal>
      )}
    </>
  )
}

function PedidosDoCliente({ id }: { id: string }) {
  const consulta = useCallback(
    () => supabase.from('vw_pedidos').select('*').eq('cliente_id', id).order('created_at', { ascending: false }).returns<Pedido[]>(),
    [id],
  )
  const { dados: pedidos, erro } = useConsulta(consulta)

  return (
    <div className="border-t border-slate-200 px-4 pb-3">
      <Erro>{erro}</Erro>
      {!pedidos && !erro && <Carregando />}
      {pedidos?.length === 0 && <Vazio>Este cliente ainda não tem pedidos.</Vazio>}
      {!!pedidos?.length && (
        <table className="tabela">
          <thead><tr><th>Pedido</th><th>Status</th><th>Valor</th><th>Data</th></tr></thead>
          <tbody>
            {pedidos.map((p) => (
              <tr key={p.id}>
                <td><Link className="text-teal-700 hover:underline" to={`/pedidos/${p.id}`}>#{p.numero}</Link></td>
                <td><Etiqueta status={p.status} /></td>
                <td>{moeda(p.valor_total)}</td>
                <td>{data(p.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
