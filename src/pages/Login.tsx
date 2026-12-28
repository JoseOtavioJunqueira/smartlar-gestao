import { useState, type FormEvent } from 'react'
import { Campo, Erro } from '../components/ui'
import { mensagemDeErro } from '../lib/dados'
import { supabase } from '../lib/supabase'

export default function Login() {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function entrar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setErro(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha })
    if (error) setErro(error.code === 'invalid_credentials' ? 'E-mail ou senha incorretos.' : mensagemDeErro(error))
    setEnviando(false)
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={entrar} className="cartao w-full max-w-sm space-y-4 p-6">
        <div>
          <h1 className="text-xl font-bold text-teal-700">SmartLar</h1>
          <p className="text-sm text-slate-500">Entre para gerenciar seus pedidos</p>
        </div>
        <Campo rotulo="E-mail">
          <input className="campo" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </Campo>
        <Campo rotulo="Senha">
          <input className="campo" type="password" autoComplete="current-password" required value={senha} onChange={(e) => setSenha(e.target.value)} />
        </Campo>
        <Erro>{erro}</Erro>
        <button className="btn-primario w-full" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </div>
  )
}
