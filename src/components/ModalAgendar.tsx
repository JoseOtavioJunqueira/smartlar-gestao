import { useState, type FormEvent } from 'react'
import { mudarStatus, useConsulta } from '../lib/dados'
import { supabase } from '../lib/supabase'
import type { Pedido, Tecnico } from '../lib/tipos'
import { Campo, Erro, Modal } from './ui'

const buscarTecnicos = () => supabase.from('tecnicos').select('*').order('nome').returns<Tecnico[]>()

export default function ModalAgendar({ pedido, aoFechar, aoSalvar }: { pedido: Pedido; aoFechar: () => void; aoSalvar: () => void }) {
  const { dados: tecnicos, erro: erroTecnicos } = useConsulta(buscarTecnicos)
  const [tecnico, setTecnico] = useState('')
  const [quando, setQuando] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    if (!tecnico || !quando) return setErro('Escolha o técnico e a data.')
    // O campo não tem fuso. A SmartLar atende em São Paulo (UTC-3, sem horário de verão).
    const instalacao = new Date(`${quando}:00-03:00`)
    if (instalacao < new Date()) return setErro('A data da instalação precisa ser no futuro.')
    setSalvando(true)
    const falha = await mudarStatus(pedido.id, pedido.status, 'agendado', { tecnico_id: tecnico, data_instalacao: instalacao.toISOString() })
    setSalvando(false)
    if (falha) return setErro(falha)
    aoSalvar()
  }

  return (
    <Modal titulo={`Agendar pedido #${pedido.numero}`} aoFechar={aoFechar}>
      <form onSubmit={salvar} className="space-y-3">
        <Campo rotulo="Técnico *">
          <select className="campo" required value={tecnico} onChange={(e) => setTecnico(e.target.value)}>
            <option value="">Selecione</option>
            {tecnicos?.map((t) => <option key={t.id} value={t.id}>{t.nome} ({t.especialidade})</option>)}
          </select>
        </Campo>
        <Campo rotulo="Data e hora *">
          <input className="campo" type="datetime-local" required value={quando} onChange={(e) => setQuando(e.target.value)} />
        </Campo>
        <Erro>{erro ?? erroTecnicos}</Erro>
        <button className="btn-primario w-full" disabled={salvando}>{salvando ? 'Salvando…' : 'Confirmar agendamento'}</button>
      </form>
    </Modal>
  )
}
