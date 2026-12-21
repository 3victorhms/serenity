import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { api, sair } from '../api.js'
import CartaoFaceId from '../components/CartaoFaceId.jsx'
import FormEvento from '../components/FormEvento.jsx'
import { Aviso, Botao, Erro, Girando, Grupo, Painel } from '../components/ui.jsx'
import { useAviso, useDemora } from '../hooks.js'
import { TIPOS, diaDoMes, hora, mesCurto, paraData } from '../util.js'

export default function Eventos() {
  const navegar = useNavigate()
  const [eventos, setEventos] = useState(null)
  const [erro, setErro] = useState(null)
  const [criando, setCriando] = useState(false)
  const demorou = useDemora(eventos === null && !erro)
  const [aviso, setAviso] = useAviso()

  const carregar = useCallback(async () => {
    try {
      setEventos(await api('/api/eventos'))
      setErro(null)
    } catch (err) {
      setErro(err.message)
    }
  }, [])

  useEffect(() => {
    carregar()
  }, [carregar])

  const fecharCriacao = useCallback(() => setCriando(false), [])

  function sairDaConta() {
    sair()
    navegar('/', { replace: true })
  }

  const inicioDeHoje = new Date()
  inicioDeHoje.setHours(0, 0, 0, 0)
  const proximos = (eventos || [])
    .filter((e) => paraData(e.dataHora) >= inicioDeHoje)
    .sort((a, b) => paraData(a.dataHora) - paraData(b.dataHora))
  const anteriores = (eventos || []).filter((e) => paraData(e.dataHora) < inicioDeHoje)

  return (
    <main className="pt-seguro pb-seguro mx-auto min-h-dvh max-w-2xl px-4">
      <div className="flex items-center justify-between">
        <button onClick={sairDaConta} className="-ml-1 min-h-11 px-1 text-destaque">
          Sair
        </button>
        <button onClick={() => setCriando(true)} className="min-h-11 px-1 font-semibold text-destaque">
          Novo evento
        </button>
      </div>
      <h1 className="mt-1 mb-6 text-[34px] font-bold tracking-tight">Eventos</h1>

      <CartaoFaceId aoAtivar={() => setAviso('Face ID ativado neste aparelho.')} />

      <Erro>{erro}</Erro>
      {erro && (
        <Botao variante="suave" onClick={carregar} className="mt-3 w-full">
          Tentar de novo
        </Botao>
      )}

      {eventos === null && !erro && (
        <div className="py-16 text-center text-tinta-2">
          <Girando />
          {demorou && <p className="mt-3 text-[15px]">O servidor está acordando. Pode levar até um minuto.</p>}
        </div>
      )}

      {eventos?.length === 0 && (
        <div className="rounded-2xl bg-cartao px-6 py-10 text-center">
          <p className="font-convite text-[28px] font-semibold">Nenhum evento ainda</p>
          <p className="mx-auto mt-2 max-w-xs text-tinta-2">
            Crie o primeiro evento para montar a lista de convidados e gerar o código dos seguranças.
          </p>
          <Botao onClick={() => setCriando(true)} className="mt-6">
            Criar evento
          </Botao>
        </div>
      )}

      <div className="space-y-8">
        {proximos.length > 0 && <ListaEventos titulo="Próximos" eventos={proximos} />}
        {anteriores.length > 0 && <ListaEventos titulo="Já realizados" eventos={anteriores} apagado />}
      </div>

      <Painel aberto={criando} aoFechar={fecharCriacao} titulo="Novo evento">
        <FormEvento aoSalvar={(e) => navegar(`/admin/eventos/${e.id}`)} />
      </Painel>

      <Aviso texto={aviso} />
    </main>
  )
}

function ListaEventos({ titulo, eventos, apagado }) {
  return (
    <Grupo titulo={titulo}>
      <ul className="divide-y divide-linha">
        {eventos.map((e) => (
          <li key={e.id}>
            <Link
              to={`/admin/eventos/${e.id}`}
              className="flex items-center gap-4 px-4 py-3 active:bg-linha/50"
            >
              <div className={`w-12 shrink-0 text-center ${apagado ? 'text-tinta-2' : 'text-destaque'}`}>
                <div className="font-convite text-[30px] leading-none font-semibold">{diaDoMes(e.dataHora)}</div>
                <div className="text-[13px]">{mesCurto(e.dataHora)}</div>
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 font-semibold leading-snug">{e.nome}</p>
                <p className="truncate text-[15px] text-tinta-2">
                  {TIPOS[e.tipo]} às {hora(e.dataHora)}
                </p>
                {e.local && <p className="truncate text-[15px] text-tinta-2">{e.local}</p>}
              </div>
              <div className="shrink-0 text-right text-[15px] text-tinta-2">
                <span className="text-tinta tabular-nums">{e.presentes}</span>/{e.totalConvidados}
              </div>
              <span aria-hidden="true" className="text-tinta-2/60">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Grupo>
  )
}
