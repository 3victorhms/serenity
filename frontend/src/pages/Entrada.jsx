import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { api, lerSessao, pegarAviso, salvarSessao } from '../api.js'
import { Botao, Erro } from '../components/ui.jsx'
import { useDemora } from '../hooks.js'

const TAMANHO = 6

export default function Entrada() {
  const navegar = useNavigate()
  const [codigo, setCodigo] = useState('')
  const [focado, setFocado] = useState(false)
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(() => pegarAviso())
  const demorou = useDemora(carregando)

  const sessao = lerSessao()
  if (sessao?.perfil === 'ADMIN') return <Navigate to="/admin" replace />
  if (sessao?.perfil === 'SEGURANCA') return <Navigate to="/portaria" replace />

  function digitar(valor) {
    setCodigo(valor.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, TAMANHO))
    setErro(null)
  }

  async function entrar(e) {
    e.preventDefault()
    if (codigo.length < TAMANHO) {
      setErro(`O código tem ${TAMANHO} letras e números.`)
      return
    }
    setCarregando(true)
    setErro(null)
    try {
      const r = await api('/api/auth/codigo', { metodo: 'POST', corpo: { codigo } })
      salvarSessao({ token: r.token, perfil: r.perfil, evento: r.evento })
      navegar('/portaria', { replace: true })
    } catch (err) {
      setErro(err.message)
      setCarregando(false)
    }
  }

  return (
    <main className="pt-seguro pb-seguro mx-auto flex min-h-dvh max-w-sm flex-col px-6">
      <div className="flex flex-1 flex-col justify-center">
        <h1 className="text-center font-convite text-[64px] leading-none font-semibold tracking-tight text-destaque">
          Serenity
        </h1>
        <p className="mt-2 text-center text-tinta-2">Lista de convidados</p>

        <form onSubmit={entrar} className="mt-14 space-y-5">
          <div>
            <label htmlFor="codigo" className="mb-3 block text-center text-[15px] text-tinta-2">
              Digite o código do evento
            </label>
            <div className="relative">
              <div className="flex justify-between gap-2" aria-hidden="true">
                {Array.from({ length: TAMANHO }, (_, i) => {
                  const ativa = focado && (i === codigo.length || (i === TAMANHO - 1 && codigo.length === TAMANHO))
                  return (
                    <div
                      key={i}
                      className={`flex h-16 flex-1 items-center justify-center rounded-xl bg-cartao font-convite text-[34px] font-semibold text-tinta transition-shadow ${
                        ativa ? 'ring-2 ring-destaque' : 'ring-1 ring-linha'
                      }`}
                    >
                      {codigo[i] || ''}
                    </div>
                  )
                })}
              </div>
              <input
                id="codigo"
                value={codigo}
                onChange={(e) => digitar(e.target.value)}
                onFocus={() => setFocado(true)}
                onBlur={() => setFocado(false)}
                autoCapitalize="characters"
                autoComplete="one-time-code"
                autoCorrect="off"
                spellCheck={false}
                inputMode="text"
                maxLength={TAMANHO}
                className="absolute inset-0 w-full cursor-text bg-transparent text-transparent caret-transparent outline-none focus-visible:outline-none selection:bg-transparent"
              />
            </div>
          </div>

          <Erro>{erro}</Erro>

          <Botao type="submit" carregando={carregando} className="w-full">
            Entrar no evento
          </Botao>
          {demorou && (
            <p className="text-center text-[15px] text-tinta-2">
              O servidor está acordando. Pode levar até um minuto na primeira vez.
            </p>
          )}
        </form>
      </div>

      <Link to="/admin/entrar" className="mx-auto mt-8 flex min-h-11 items-center px-3 text-destaque">
        Sou a cerimonialista
      </Link>
    </main>
  )
}
