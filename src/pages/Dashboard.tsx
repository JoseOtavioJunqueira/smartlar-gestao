import { Link } from 'react-router'
import { Carregando, Erro, Titulo, Vazio } from '../components/ui'
import { useConsulta } from '../lib/dados'
import { data, dataHora, moeda } from '../lib/formato'
import { supabase } from '../lib/supabase'
import type { Indicadores, Pedido } from '../lib/tipos'

const buscarIndicadores = () => supabase.from('vw_dashboard').select('*').single<Indicadores>()
const buscarInstalacoes = () =>
  supabase.from('vw_proximas_instalacoes').select('*').order('data_instalacao').returns<(Pedido & { atrasada: boolean })[]>()
const buscarOrcamentos = () =>
  supabase.from('vw_pedidos').select('*').eq('status', 'orcamento').order('created_at').returns<Pedido[]>()

export default function Dashboard() {
  const indicadores = useConsulta(buscarIndicadores)
  const instalacoes = useConsulta(buscarInstalacoes)
  const orcamentos = useConsulta(buscarOrcamentos)
  const i = indicadores.dados

  return (
    <>
      <Titulo acao={<Link className="btn-primario" to="/pedidos/novo">Novo pedido</Link>}>Dashboard</Titulo>
      <Erro>{indicadores.erro ?? instalacoes.erro ?? orcamentos.erro}</Erro>

      {i && (
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Indicador nome="Pedidos no mês" valor={String(i.pedidos_mes)} />
          <Indicador nome="Faturado no mês" valor={moeda(i.faturado_mes)} detalhe={`Desde o início: ${moeda(i.faturado_total)}`} />
          <Indicador nome="A receber" valor={moeda(i.a_receber)} detalhe="Aprovados, agendados e em andamento" />
          <Link to="/pedidos?status=aprovado"><Indicador nome="Aguardando agendamento" valor={String(i.aguardando_agendamento)} detalhe="Ver pedidos aprovados" /></Link>
        </div>
      )}

      <section className="cartao mb-4 overflow-x-auto">
        <h2 className="mb-2 font-semibold">Instalações dos próximos 7 dias</h2>
        {!instalacoes.dados && !instalacoes.erro && <Carregando />}
        {instalacoes.dados?.length === 0 && <Vazio>Nenhuma instalação agendada.</Vazio>}
        {!!instalacoes.dados?.length && (
          <table className="tabela">
            <thead><tr><th>Data</th><th>Cliente</th><th>Endereço</th><th>Técnico</th></tr></thead>
            <tbody>
              {instalacoes.dados.map((p) => (
                <tr key={p.id}>
                  <td className="whitespace-nowrap">{dataHora(p.data_instalacao!)}{p.atrasada && <span className="ml-2 font-medium text-red-700">Atrasada</span>}</td>
                  <td><Link className="text-teal-700 hover:underline" to={`/pedidos/${p.id}`}>{p.cliente_nome}</Link></td>
                  <td>{p.cliente_endereco}</td>
                  <td>{p.tecnico_nome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="cartao overflow-x-auto">
        <h2 className="mb-2 font-semibold">Orçamentos aguardando aprovação</h2>
        {!orcamentos.dados && !orcamentos.erro && <Carregando />}
        {orcamentos.dados?.length === 0 && <Vazio>Nenhum orçamento pendente.</Vazio>}
        {!!orcamentos.dados?.length && (
          <table className="tabela">
            <thead><tr><th>Enviado em</th><th>Cliente</th><th>Valor</th><th /></tr></thead>
            <tbody>
              {orcamentos.dados.map((p) => (
                <tr key={p.id}>
                  <td>{data(p.created_at)}</td><td>{p.cliente_nome}</td><td>{moeda(p.valor_total)}</td>
                  <td className="text-right"><Link className="btn py-1" to={`/pedidos/${p.id}`}>Abrir</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}

function Indicador({ nome, valor, detalhe }: { nome: string; valor: string; detalhe?: string }) {
  return (
    <div className="cartao h-full">
      <p className="text-sm text-slate-500">{nome}</p>
      <p className="mt-1 text-2xl font-semibold">{valor}</p>
      {detalhe && <p className="mt-1 text-xs text-slate-500">{detalhe}</p>}
    </div>
  )
}
