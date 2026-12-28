import { useCallback, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Carregando, Erro, Etiqueta, Titulo, Vazio } from '../components/ui'
import { mudarStatus, useConsulta } from '../lib/dados'
import { dataHora, telefone } from '../lib/formato'
import { TRANSICOES } from '../lib/status'
import { supabase } from '../lib/supabase'
import type { Pedido, Tecnico } from '../lib/tipos'

const buscarTecnicos = () => supabase.from('tecnicos').select('*').order('nome').returns<Tecnico[]>()

export default function Agenda() {
  const { dados: tecnicos, erro } = useConsulta(buscarTecnicos)
  // Técnico na URL: cada um pode salvar o link da própria agenda no celular.
  const [params, setParams] = useSearchParams()
  const escolhido = tecnicos?.find((t) => t.id === params.get('tecnico')) ?? tecnicos?.[0]

  return (
    <>
      <Titulo>Agenda dos técnicos</Titulo>
      <Erro>{erro}</Erro>
      {!tecnicos && !erro && <Carregando />}
      <div className="mb-4 flex gap-2">
        {tecnicos?.map((t) => (
          <button key={t.id} aria-pressed={t.id === escolhido?.id} className={t.id === escolhido?.id ? 'btn-primario' : 'btn'} onClick={() => setParams({ tecnico: t.id }, { replace: true })}>
            {t.nome}
          </button>
        ))}
      </div>
      {escolhido && (
        <>
          <p className="mb-3 text-sm text-slate-500">{escolhido.especialidade} · {telefone(escolhido.telefone)}</p>
          <Instalacoes key={escolhido.id} tecnicoId={escolhido.id} />
        </>
      )}
    </>
  )
}

function Instalacoes({ tecnicoId }: { tecnicoId: string }) {
  const { dados: pedidos, erro: erroConsulta, recarregar } = useConsulta(useCallback(
    () => supabase.from('vw_pedidos').select('*').eq('tecnico_id', tecnicoId).in('status', ['agendado', 'em_andamento']).order('data_instalacao').returns<Pedido[]>(),
    [tecnicoId],
  ))
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function avancar(p: Pedido) {
    setSalvando(true)
    setErro(await mudarStatus(p.id, p.status, TRANSICOES[p.status][0].para))
    setSalvando(false)
    recarregar()
  }

  return (
    <>
      <Erro>{erro ?? erroConsulta}</Erro>
      {!pedidos && !erroConsulta && <Carregando />}
      {pedidos?.length === 0 && <Vazio>Nenhuma instalação agendada.</Vazio>}
      <ul className="space-y-3">
        {pedidos?.map((p) => (
          <li key={p.id} className="cartao flex flex-wrap items-center justify-between gap-3 text-sm">
            <div className="space-y-0.5">
              <p className="font-semibold">{dataHora(p.data_instalacao!)} <Etiqueta status={p.status} /></p>
              <p><Link className="text-teal-700 hover:underline" to={`/pedidos/${p.id}`}>#{p.numero}</Link> {p.cliente_nome} · {telefone(p.cliente_telefone)}</p>
              <p className="text-slate-500">{p.cliente_endereco}</p>
              <p>{p.itens_resumo}</p>
              {p.observacoes && <p className="text-amber-800">Obs.: {p.observacoes}</p>}
            </div>
            <button className="btn-primario" disabled={salvando} onClick={() => avancar(p)}>{TRANSICOES[p.status][0].acao}</button>
          </li>
        ))}
      </ul>
    </>
  )
}
