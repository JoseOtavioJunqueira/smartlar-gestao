import { useState, type FormEvent } from 'react'
import { Campo, Carregando, Erro, Modal, Titulo, Vazio } from '../components/ui'
import { mensagemDeErro, useConsulta } from '../lib/dados'
import { lerPreco, moeda } from '../lib/formato'
import { supabase } from '../lib/supabase'
import type { Produto } from '../lib/tipos'

const buscarProdutos = () => supabase.from('produtos').select('*').order('categoria').order('nome').returns<Produto[]>()

export default function Produtos() {
  const { dados: produtos, erro, recarregar } = useConsulta(buscarProdutos)
  const [novo, setNovo] = useState(false)
  const categorias = [...new Set(produtos?.map((p) => p.categoria))]

  return (
    <>
      <Titulo acao={<button className="btn-primario" onClick={() => setNovo(true)}>Novo produto</button>}>Produtos</Titulo>
      <Erro>{erro}</Erro>
      {!produtos && !erro && <Carregando />}
      {produtos?.length === 0 && <Vazio>Nenhum produto cadastrado.</Vazio>}
      {categorias.map((categoria) => (
        <section key={categoria} className="cartao mb-4">
          <h2 className="mb-2 font-semibold">{categoria}</h2>
          <ul className="divide-y divide-slate-100">
            {produtos!.filter((p) => p.categoria === categoria).map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-medium">{p.nome}</p>
                  <p className="text-sm text-slate-500">{p.descricao}</p>
                </div>
                <Preco produto={p} aoSalvar={recarregar} />
              </li>
            ))}
          </ul>
        </section>
      ))}
      {novo && (
        <Modal titulo="Novo produto" aoFechar={() => setNovo(false)}>
          <FormProduto categorias={categorias} aoSalvar={() => { setNovo(false); recarregar() }} />
        </Modal>
      )}
    </>
  )
}

function Preco({ produto, aoSalvar }: { produto: Produto; aoSalvar: () => void }) {
  const [texto, setTexto] = useState<string | null>(null) // null = não está editando
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  if (texto === null) {
    return (
      <div className="flex items-center gap-3 text-sm">
        <span className="font-medium">{moeda(produto.preco_unitario)}</span>
        <button className="text-teal-700 hover:underline" aria-label={`Editar preço de ${produto.nome}`} onClick={() => setTexto(produto.preco_unitario.toFixed(2).replace('.', ','))}>
          Editar preço
        </button>
      </div>
    )
  }

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const preco = lerPreco(texto!)
    if (preco === null) return setErro('Preço inválido. Ex.: 450,00')
    setSalvando(true)
    const { error } = await supabase.from('produtos').update({ preco_unitario: preco }).eq('id', produto.id)
    setSalvando(false)
    if (error) return setErro(mensagemDeErro(error))
    setErro(null)
    setTexto(null)
    aoSalvar()
  }

  return (
    <form onSubmit={salvar} className="text-sm">
      <div className="flex items-center gap-2">
        <input className="campo w-28" autoFocus inputMode="decimal" aria-label={`Preço de ${produto.nome}`} value={texto} onChange={(e) => setTexto(e.target.value)} />
        <button className="btn-primario" disabled={salvando}>Salvar</button>
        <button type="button" className="btn" onClick={() => { setTexto(null); setErro(null) }}>Cancelar</button>
      </div>
      <Erro>{erro}</Erro>
    </form>
  )
}

function FormProduto({ categorias, aoSalvar }: { categorias: string[]; aoSalvar: () => void }) {
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const campos = new FormData(e.currentTarget)
    const texto = (nome: string) => String(campos.get(nome)).trim()
    const preco = lerPreco(texto('preco'))
    if (!texto('nome') || !texto('categoria')) return setErro('Preencha nome e categoria.')
    if (preco === null) return setErro('Preço inválido. Ex.: 450,00')

    setSalvando(true)
    const { error } = await supabase.from('produtos').insert({
      nome: texto('nome'), categoria: texto('categoria'), preco_unitario: preco, descricao: texto('descricao') || null,
    })
    setSalvando(false)
    if (error) return setErro(error.code === '23505' ? 'Já existe um produto com esse nome.' : mensagemDeErro(error))
    aoSalvar()
  }

  return (
    <form onSubmit={salvar} className="space-y-3">
      <Campo rotulo="Nome *"><input className="campo" name="nome" required /></Campo>
      <Campo rotulo="Categoria *"><input className="campo" name="categoria" list="categorias" required /></Campo>
      <datalist id="categorias">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
      <Campo rotulo="Preço (R$) *"><input className="campo" name="preco" inputMode="decimal" placeholder="450,00" required /></Campo>
      <Campo rotulo="Descrição"><input className="campo" name="descricao" /></Campo>
      <Erro>{erro}</Erro>
      <button className="btn-primario w-full" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar produto'}</button>
    </form>
  )
}
