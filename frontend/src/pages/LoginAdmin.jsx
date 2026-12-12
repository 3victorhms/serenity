import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { api, lerSessao, pegarAviso, salvarSessao } from '../api.js'
import { Botao, Campo, Erro } from '../components/ui.jsx'
import { useDemora } from '../hooks.js'

export default function LoginAdmin() {
  const navegar = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(() => pegarAviso())
  const demorou = useDemora(carregando)

  if (lerSessao()?.perfil === 'ADMIN') return <Navigate to="/admin" replace />

  async function entrar(e) {
    e.preventDefault()
    setCarregando(true)
    setErro(null)
    try {
      const r = await api('/api/auth/admin', { metodo: 'POST', corpo: { email, senha } })
      salvarSessao({ token: r.token, perfil: r.perfil })
      navegar('/admin', { replace: true })
    } catch (err) {
      setErro(err.message)
      setCarregando(false)
    }
  }

  return (
    <main className="pt-seguro pb-seguro mx-auto min-h-dvh max-w-sm px-6">
      <Link to="/" className="-ml-1 flex min-h-11 w-fit items-center px-1 text-destaque">
        ‹ Voltar
      </Link>
      <h1 className="mt-6 font-convite text-[40px] leading-tight font-semibold">Área da cerimonialista</h1>
      <p className="mt-2 text-tinta-2">Monte os eventos e as listas de convidados.</p>

      <form onSubmit={entrar} className="mt-10 space-y-4">
        <Campo
          rotulo="E-mail"
          type="email"
          autoComplete="username"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Campo
          rotulo="Senha"
          type="password"
          autoComplete="current-password"
          required
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
        <Erro>{erro}</Erro>
        <Botao type="submit" carregando={carregando} className="w-full">
          Entrar
        </Botao>
        {demorou && (
          <p className="text-center text-[15px] text-tinta-2">
            O servidor está acordando. Pode levar até um minuto na primeira vez.
          </p>
        )}
      </form>
    </main>
  )
}
