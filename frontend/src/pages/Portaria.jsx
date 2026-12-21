import { useCallback, useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { api, lerSessao, sair } from '../api.js'
import FormConvidado from '../components/FormConvidado.jsx'
import ListaConvidados from '../components/ListaConvidados.jsx'
import PainelConvidado from '../components/PainelConvidado.jsx'
import PuxarParaAtualizar from '../components/PuxarParaAtualizar.jsx'
import { Aviso, Botao, Busca, Erro, Girando, Painel, Progresso, Segmentos } from '../components/ui.jsx'
import { useAtualizacao, useAviso } from '../hooks.js'
import { FILTROS, dataPorExtenso, filtrar } from '../util.js'

export default function Portaria() {
  const navegar = useNavigate()
  const sessao = lerSessao()
  const eventoId = sessao?.evento?.id
  const [evento, setEvento] = useState(sessao?.evento || null)
  const [convidados, setConvidados] = useState(null)
  const [erro, setErro] = useState(null)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [painel, setPainel] = useState(null)
  const [aviso, setAviso] = useAviso(6000)

  const carregar = useCallback(async () => {
    try {
      const [e, lista] = await Promise.all([
        api(`/api/eventos/${eventoId}`),
        api(`/api/eventos/${eventoId}/convidados`),
      ])
      setEvento(e)
      setConvidados(lista)
      setErro(null)
    } catch (err) {
      setErro(err.message)
    }
  }, [eventoId])

  useEffect(() => {
    carregar()
  }, [carregar])

  useAtualizacao(carregar, 8000)

  const fechar = useCallback(() => setPainel(null), [])

  function trocar(c) {
    setConvidados((lista) => lista.map((x) => (x.id === c.id ? c : x)))
  }

  async function marcar(c) {
    trocar({ ...c, presente: true, chegadaEm: new Date().toISOString() })
    setAviso({ texto: `${c.nome} chegou.`, desfazer: c })
    try {
      trocar(await api(`/api/eventos/${eventoId}/convidados/${c.id}/presenca`, { metodo: 'POST' }))
    } catch (err) {
      trocar(c)
      setAviso({ texto: err.message })
    }
  }

  async function desfazer(c) {
    setAviso(null)
    trocar(c)
    try {
      trocar(await api(`/api/eventos/${eventoId}/convidados/${c.id}/presenca`, { metodo: 'DELETE' }))
    } catch (err) {
      setAviso({ texto: err.message })
    }
  }

  async function desmarcar(c) {
    trocar({ ...c, presente: false, chegadaEm: null })
    setAviso({ texto: `Chegada de ${c.nome} desfeita.` })
    try {
      trocar(await api(`/api/eventos/${eventoId}/convidados/${c.id}/presenca`, { metodo: 'DELETE' }))
    } catch (err) {
      trocar(c)
      setAviso({ texto: err.message })
    }
  }

  const acoes = (c) => ({
    esquerda: [
      c.presente
        ? { rotulo: 'Desfazer', cor: 'neutro', aoAgir: () => desmarcar(c) }
        : { rotulo: 'Chegou', cor: 'ok', aoAgir: () => marcar(c) },
    ],
  })

  function sairDaPortaria() {
    if (!window.confirm('Sair da lista? Para voltar, você vai precisar do código do evento.')) return
    sair()
    navegar('/', { replace: true })
  }

  if (!eventoId) {
    sair()
    return <Navigate to="/" replace />
  }

  const total = convidados?.length || 0
  const presentes = convidados?.filter((c) => c.presente).length || 0
  const visiveis = convidados ? filtrar(convidados, busca, filtro) : []
  const buscando = busca.trim().length > 0

  return (
    <main className="pt-seguro mx-auto min-h-dvh max-w-lg px-4 pb-32">
      <PuxarParaAtualizar aoAtualizar={carregar} />
      <div className="flex items-center justify-between">
        <span className="text-[15px] text-tinta-2">Portaria</span>
        <button onClick={sairDaPortaria} className="-mr-1 min-h-11 px-1 text-destaque">
          Sair
        </button>
      </div>

      {evento && (
        <header className="mb-5">
          <h1 className="font-convite text-[34px] leading-[1.05] font-semibold text-balance">{evento.nome}</h1>
          <p className="mt-1 text-[15px] text-tinta-2">{dataPorExtenso(evento.dataHora)}</p>
          {evento.observacoes && (
            <p className="mt-3 rounded-xl bg-destaque-suave px-4 py-3 text-[15px] whitespace-pre-line">
              {evento.observacoes}
            </p>
          )}
        </header>
      )}

      {convidados && (
        <section className="mb-4" aria-label="Chegadas">
          <p className="mb-2">
            <span className="text-[28px] font-semibold tabular-nums">{presentes}</span>
            <span className="text-tinta-2"> de {total} chegaram</span>
          </p>
          <Progresso feitos={presentes} total={total} />
        </section>
      )}

      <div className="sticky top-0 z-10 -mx-4 space-y-2 bg-fundo/95 px-4 pt-2 pb-3 backdrop-blur">
        <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar pelo nome" />
        <Segmentos rotulo="Mostrar" opcoes={FILTROS} valor={filtro} aoMudar={setFiltro} />
      </div>

      {erro && !convidados && (
        <div className="space-y-3">
          <Erro>{erro}</Erro>
          <Botao variante="suave" onClick={carregar} className="w-full">
            Tentar de novo
          </Botao>
        </div>
      )}
      {erro && convidados && (
        <p className="mb-3 text-center text-[14px] text-perigo">Sem conexão. Mostrando a última lista carregada.</p>
      )}

      {!convidados && !erro && (
        <div className="py-16 text-center text-tinta-2">
          <Girando />
        </div>
      )}

      {convidados && visiveis.length > 0 && (
        <ListaConvidados convidados={visiveis} aoTocar={(c) => setPainel(c)} aoMarcar={marcar} acoes={acoes} />
      )}

      {convidados && visiveis.length === 0 && (
        <div className="rounded-2xl bg-cartao px-5 py-8 text-center">
          <p className="text-tinta-2">
            {buscando
              ? 'Ninguém com esse nome na lista.'
              : filtro === 'chegaram'
                ? 'Ninguém chegou ainda.'
                : filtro === 'faltam'
                  ? 'Todos já chegaram.'
                  : 'A lista ainda está vazia.'}
          </p>
          {buscando && (
            <Botao variante="suave" onClick={() => setPainel('adicionar')} className="mt-4">
              Adicionar “{busca.trim()}”
            </Botao>
          )}
        </div>
      )}

      <div className="pb-seguro fixed inset-x-0 bottom-0 z-20 border-t border-linha bg-fundo/95 px-4 pt-3 backdrop-blur">
        <div className="mx-auto max-w-lg">
          <Botao onClick={() => setPainel('adicionar')} className="w-full">
            Adicionar quem não está na lista
          </Botao>
        </div>
      </div>

      <Painel aberto={painel === 'adicionar'} aoFechar={fechar} titulo="Adicionar na entrada">
        <p className="mb-4 text-[15px] text-tinta-2">
          A pessoa entra na lista já marcada como presente, e a cerimonialista vê que ela foi adicionada na entrada.
        </p>
        <FormConvidado
          eventoId={eventoId}
          nomeInicial={buscando ? busca.trim() : ''}
          textoBotao="Adicionar e marcar que chegou"
          aoSalvar={(c) => {
            setConvidados((lista) => [...(lista || []), c])
            setPainel(null)
            setBusca('')
            setAviso({ texto: `${c.nome} foi adicionado e marcado como presente.` })
          }}
        />
      </Painel>

      <Painel aberto={typeof painel === 'object' && painel !== null} aoFechar={fechar} titulo={painel?.nome || ''}>
        {painel && typeof painel === 'object' && (
          <PainelConvidado
            key={painel.id}
            eventoId={eventoId}
            convidado={painel}
            aoMudar={(c) => {
              trocar(c)
              setPainel(null)
            }}
          />
        )}
      </Painel>

      <Aviso
        texto={aviso?.texto}
        acao={aviso?.desfazer ? 'Desfazer' : null}
        aoAgir={() => desfazer(aviso.desfazer)}
      />
    </main>
  )
}
