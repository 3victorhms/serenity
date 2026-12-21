import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { api, lerSessao, pegarAviso, salvarSessao } from '../api.js'
import { Botao, Campo, Erro } from '../components/ui.jsx'
import { FaceIdCancelado, aparelhoTemFaceId, entrarComFaceId, faceIdAtivadoAqui, prepararEntrada } from '../faceId.js'
import { useDemora } from '../hooks.js'

export default function LoginAdmin() {
  const navegar = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [usandoFaceId, setUsandoFaceId] = useState(false)
  const [mostrarFaceId, setMostrarFaceId] = useState(false)
  const [preparado, setPreparado] = useState(null)
  const [erro, setErro] = useState(() => pegarAviso())
  const demorou = useDemora(carregando || usandoFaceId)
  const jaEntrou = lerSessao()?.perfil === 'ADMIN'

  useEffect(() => {
    if (jaEntrou || !faceIdAtivadoAqui()) return
    let ativo = true
    aparelhoTemFaceId().then((tem) => {
      if (!ativo || !tem) return
      setMostrarFaceId(true)
      prepararEntrada()
        .then((p) => ativo && setPreparado(p))
        .catch(() => {})
    })
    return () => {
      ativo = false
    }
  }, [jaEntrou])

  if (jaEntrou) return <Navigate to="/admin" replace />

  function concluir(r) {
    salvarSessao({ token: r.token, perfil: r.perfil })
    navegar('/admin', { replace: true })
  }

  async function entrar(e) {
    e.preventDefault()
    setCarregando(true)
    setErro(null)
    try {
      concluir(await api('/api/auth/admin', { metodo: 'POST', corpo: { email, senha } }))
    } catch (err) {
      setErro(err.message)
      setCarregando(false)
    }
  }

  async function entrarComRosto() {
    setUsandoFaceId(true)
    setErro(null)
    const pedido = preparado
    setPreparado(null)
    try {
      concluir(await entrarComFaceId(pedido))
    } catch (err) {
      if (!(err instanceof FaceIdCancelado)) setErro(err.message)
      if (!faceIdAtivadoAqui()) setMostrarFaceId(false)
      setUsandoFaceId(false)
      prepararEntrada()
        .then(setPreparado)
        .catch(() => {})
    }
  }

  return (
    <main className="pt-seguro pb-seguro mx-auto min-h-dvh max-w-sm px-6">
      <Link to="/" className="-ml-1 flex min-h-11 w-fit items-center px-1 text-destaque">
        ‹ Voltar
      </Link>
      <h1 className="mt-6 font-convite text-[40px] leading-tight font-semibold">Área da cerimonialista</h1>
      <p className="mt-2 text-tinta-2">Monte os eventos e as listas de convidados.</p>

      {mostrarFaceId && (
        <div className="mt-10">
          <Botao onClick={entrarComRosto} carregando={usandoFaceId} disabled={carregando} className="w-full">
            Entrar com Face ID
          </Botao>
          <p className="mt-8 text-center text-[15px] text-tinta-2">ou entre com e-mail e senha</p>
        </div>
      )}

      <form onSubmit={entrar} className={`${mostrarFaceId ? 'mt-4' : 'mt-10'} space-y-4`}>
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
        <Botao
          type="submit"
          variante={mostrarFaceId ? 'suave' : 'principal'}
          carregando={carregando}
          disabled={usandoFaceId}
          className="w-full"
        >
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
