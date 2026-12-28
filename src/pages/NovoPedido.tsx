import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'
import FormCliente from '../components/FormCliente'
import { Campo, Carregando, Erro, Modal, Titulo, Vazio } from '../components/ui'
import { mensagemDeErro, useConsulta } from '../lib/dados'
import { combinaCliente, moeda, telefone } from '../lib/formato'
import { PAGAMENTOS } from '../lib/status'
import { supabase } from '../lib/supabase'
import type { Cliente, Produto } from '../lib/tipos'

interface Item {
  produto: Produto
  quantidade: number
}

const buscarClientes = () => supabase.from('clientes').select('*').order('nome').returns<Cliente[]>()
const buscarProdutos = () => supabase.from('produtos').select('*').order('categoria').order('nome').returns<Produto[]>()

// Soma em centavos: em ponto flutuante, 0.1 + 0.2 não dá exatamente 0.3.
const subtotal = (i: Item) => (Math.round(i.produto.preco_unitario * 100) * i.quantidade) / 100
const somar = (itens: Item[]) => itens.reduce((t, i) => t + Math.round(subtotal(i) * 100), 0) / 100

export default function NovoPedido() {
  const navegar = useNavigate()
  const { dados: clientes, erro: erroClientes, recarregar } = useConsulta(buscarClientes)
  const { dados: produtos, erro: erroProdutos } = useConsulta(buscarProdutos)

  const [cliente, setCliente] = useState<Cliente | null>(null)
  const [itens, setItens] = useState<Item[]>([])
  const [pagamento, setPagamento] = useState('')
  const [observacoes, setObservacoes] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  function adicionar(produto: Produto, quantidade: number) {
    setErro(null)
    setItens((atual) =>
      atual.some((i) => i.produto.id === produto.id)
        ? atual.map((i) => (i.produto.id === produto.id ? { ...i, quantidade: i.quantidade + quantidade } : i))
        : [...atual, { produto, quantidade }],
    )
  }

  async function salvar() {
    if (!cliente) return setErro('Selecione o cliente.')
    if (itens.length === 0) return setErro('Adicione pelo menos um produto.')
    if (!pagamento) return setErro('Selecione a forma de pagamento.')
    setSalvando(true)
    setErro(null)
    // Pedido e itens são gravados numa única transação no banco, que também define preço e total.
    const { data: id, error } = await supabase.rpc('criar_pedido', {
      p_cliente_id: cliente.id,
      p_forma_pagamento: pagamento,
      p_observacoes: observacoes,
      p_itens: itens.map((i) => ({ produto_id: i.produto.id, quantidade: i.quantidade })),
    })
    if (error) {
      setSalvando(false)
      return setErro(mensagemDeErro(error))
    }
    navegar(`/pedidos/${id}`)
  }

  if (erroClientes || erroProdutos) return <Erro>{erroClientes ?? erroProdutos}</Erro>
  if (!clientes || !produtos) return <Carregando />

  return (
    <>
      <Titulo>Novo pedido</Titulo>
      <div className="space-y-4">
        <section className="cartao">
          <h2 className="mb-3 font-semibold">1. Cliente</h2>
          {cliente ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="text-sm">
                <p className="font-medium">{cliente.nome} · {telefone(cliente.telefone)}</p>
                <p className="text-slate-500">{cliente.endereco}</p>
              </div>
              <button className="btn" onClick={() => setCliente(null)}>Trocar cliente</button>
            </div>
          ) : (
            <EscolherCliente clientes={clientes} aoEscolher={(c) => { setCliente(c); setErro(null); recarregar() }} />
          )}
        </section>

        <section className="cartao">
          <h2 className="mb-3 font-semibold">2. Produtos</h2>
          <AdicionarProduto produtos={produtos} aoAdicionar={adicionar} />
          {itens.length === 0 ? (
            <Vazio>Nenhum produto adicionado.</Vazio>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="tabela">
                <thead><tr><th>Produto</th><th>Qtd.</th><th>Preço</th><th>Subtotal</th><th /></tr></thead>
                <tbody>
                  {itens.map((i) => (
                    <tr key={i.produto.id}>
                      <td>{i.produto.nome}</td>
                      <td>{i.quantidade}</td>
                      <td>{moeda(i.produto.preco_unitario)}</td>
                      <td className="font-medium">{moeda(subtotal(i))}</td>
                      <td className="text-right">
                        <button className="text-red-700 hover:underline" aria-label={`Remover ${i.produto.nome}`} onClick={() => setItens(itens.filter((x) => x !== i))}>Remover</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p className="mt-3 text-right text-lg font-semibold">Total: <span data-testid="total">{moeda(somar(itens))}</span></p>
        </section>

        <section className="cartao space-y-3">
          <h2 className="font-semibold">3. Pagamento e observações</h2>
          <Campo rotulo="Forma de pagamento *">
            <select className="campo" value={pagamento} onChange={(e) => { setPagamento(e.target.value); setErro(null) }}>
              <option value="">Selecione</option>
              {Object.entries(PAGAMENTOS).map(([valor, nome]) => <option key={valor} value={valor}>{nome}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Observações">
            <textarea className="campo" rows={3} placeholder="Ex.: portão eletrônico antigo, verificar compatibilidade" value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
          </Campo>
        </section>

        <Erro>{erro}</Erro>
        <button className="btn-primario w-full py-3" disabled={salvando} onClick={salvar}>{salvando ? 'Salvando…' : 'Salvar orçamento'}</button>
      </div>
    </>
  )
}

function EscolherCliente({ clientes, aoEscolher }: { clientes: Cliente[]; aoEscolher: (c: Cliente) => void }) {
  const [busca, setBusca] = useState('')
  const [novo, setNovo] = useState(false)
  const visiveis = clientes.filter((c) => combinaCliente(busca, c.nome, c.telefone))

  return (
    <>
      <div className="flex gap-2">
        <input className="campo" type="search" aria-label="Buscar cliente" placeholder="Buscar por nome ou telefone" value={busca} onChange={(e) => setBusca(e.target.value)} />
        <button className="btn whitespace-nowrap" onClick={() => setNovo(true)}>Novo cliente</button>
      </div>
      <ul className="mt-2 max-h-52 overflow-y-auto">
        {visiveis.map((c) => (
          <li key={c.id}>
            <button className="w-full rounded px-3 py-2 text-left text-sm hover:bg-slate-100" onClick={() => aoEscolher(c)}>
              {c.nome} <span className="text-slate-500">· {telefone(c.telefone)}</span>
            </button>
          </li>
        ))}
      </ul>
      {visiveis.length === 0 && <Vazio>Nenhum cliente encontrado. Cadastre um novo.</Vazio>}
      {novo && <Modal titulo="Novo cliente" aoFechar={() => setNovo(false)}><FormCliente aoSalvar={aoEscolher} /></Modal>}
    </>
  )
}

function AdicionarProduto({ produtos, aoAdicionar }: { produtos: Produto[]; aoAdicionar: (p: Produto, qtd: number) => void }) {
  const [id, setId] = useState('')
  const [quantidade, setQuantidade] = useState('1')
  const produto = produtos.find((p) => p.id === id)
  const qtd = Number(quantidade)
  const valido = produto && Number.isInteger(qtd) && qtd > 0 && qtd <= 999
  const categorias = [...new Set(produtos.map((p) => p.categoria))]

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (!valido) return
    aoAdicionar(produto, qtd)
    setId('')
    setQuantidade('1')
  }

  return (
    <form onSubmit={enviar} className="flex flex-wrap items-end gap-3">
      <div className="min-w-52 flex-1">
        <Campo rotulo="Produto">
          <select className="campo" value={id} onChange={(e) => setId(e.target.value)}>
            <option value="">Selecione</option>
            {categorias.map((c) => (
              <optgroup key={c} label={c}>
                {produtos.filter((p) => p.categoria === c).map((p) => <option key={p.id} value={p.id}>{p.nome} — {moeda(p.preco_unitario)}</option>)}
              </optgroup>
            ))}
          </select>
        </Campo>
      </div>
      <div className="w-24">
        <Campo rotulo="Quantidade"><input className="campo" type="number" min={1} max={999} step={1} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} /></Campo>
      </div>
      <p className="w-32 pb-2 text-sm">Subtotal: <strong>{valido ? moeda(subtotal({ produto, quantidade: qtd })) : '—'}</strong></p>
      <button className="btn-primario" disabled={!valido}>Adicionar</button>
    </form>
  )
}
