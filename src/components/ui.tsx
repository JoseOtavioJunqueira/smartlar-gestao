import { useEffect, useRef, type ReactNode } from 'react'
import { STATUS } from '../lib/status'
import type { Status } from '../lib/tipos'

export function Titulo({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-semibold">{children}</h1>
      {acao}
    </div>
  )
}

export function Erro({ children }: { children: ReactNode }) {
  if (!children) return null
  return (
    <p role="alert" className="my-3 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800">
      {children}
    </p>
  )
}

export const Carregando = () => <p className="py-6 text-sm text-slate-500">Carregando…</p>
export const Vazio = ({ children }: { children: ReactNode }) => (
  <p className="py-6 text-center text-sm text-slate-500">{children}</p>
)

export function Etiqueta({ status }: { status: Status }) {
  const { nome, cor } = STATUS[status]
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cor}`}>{nome}</span>
}

export function Campo({ rotulo, children }: { rotulo: string; children: ReactNode }) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-slate-600">{rotulo}</span>
      {children}
    </label>
  )
}

export function Modal({ titulo, aoFechar, children }: { titulo: string; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialogo = ref.current
    dialogo?.showModal() // <dialog> nativo já prende o foco e fecha com Esc
    return () => dialogo?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        aoFechar()
      }}
      className="m-auto w-full max-w-md rounded-lg p-5 shadow-xl backdrop:bg-slate-900/40"
    >
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">{titulo}</h2>
        <button type="button" onClick={aoFechar} aria-label="Fechar" className="px-2 text-xl text-slate-400 hover:text-slate-700">
          ×
        </button>
      </div>
      {children}
    </dialog>
  )
}
