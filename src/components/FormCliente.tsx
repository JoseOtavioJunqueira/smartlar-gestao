import { useState, type FormEvent } from 'react'
import { mensagemDeErro } from '../lib/dados'
import { limparTelefone } from '../lib/formato'
import { supabase } from '../lib/supabase'
import type { Cliente } from '../lib/tipos'
import { Campo, Erro } from './ui'

/** Usado na tela Clientes e no modal do Novo Pedido. */
export default function FormCliente({ aoSalvar }: { aoSalvar: (cliente: Cliente) => void }) {
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const campos = new FormData(form)
    const texto = (nome: string) => String(campos.get(nome)).trim()
    const telefone = limparTelefone(texto('telefone'))

    if (!texto('nome') || !texto('endereco')) return setErro('Preencha nome e endereço.')
    if (!/^\d{10,11}$/.test(telefone)) return setErro('Informe o telefone com DDD, ex.: (11) 98888-7777.')

    setSalvando(true)
    setErro(null)
    const { data, error } = await supabase
      .from('clientes')
      .insert({ nome: texto('nome'), telefone, email: texto('email') || null, endereco: texto('endereco') })
      .select()
      .single<Cliente>()
    setSalvando(false)
    if (error) return setErro(mensagemDeErro(error))
    form.reset()
    aoSalvar(data)
  }

  return (
    <form onSubmit={salvar} className="space-y-3">
      <Campo rotulo="Nome *"><input className="campo" name="nome" required /></Campo>
      <Campo rotulo="Telefone (WhatsApp) *"><input className="campo" name="telefone" type="tel" placeholder="(11) 98888-7777" required /></Campo>
      <Campo rotulo="E-mail"><input className="campo" name="email" type="email" /></Campo>
      <Campo rotulo="Endereço da instalação *"><input className="campo" name="endereco" placeholder="Rua, número, bairro, cidade" required /></Campo>
      <Erro>{erro}</Erro>
      <button className="btn-primario w-full" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar cliente'}</button>
    </form>
  )
}
