import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { api } from '../api.js'
import FormConvidado from '../components/FormConvidado.jsx'
import FormEvento from '../components/FormEvento.jsx'
import ListaConvidados from '../components/ListaConvidados.jsx'
import PainelConvidado from '../components/PainelConvidado.jsx'
import PuxarParaAtualizar from '../components/PuxarParaAtualizar.jsx'
import { Aviso, Botao, Busca, Campo, Erro, Girando, Painel, Progresso, Segmentos } from '../components/ui.jsx'
import { useAtualizacao, useAviso } from '../hooks.js'
import { FILTROS, TIPOS, dataPorExtenso, filtrar } from '../util.js'

export default function EventoAdmin() {
  const { id } = useParams()
  const navegar = useNavigate()
  const [evento, setEvento] = useState(null)
  const [convidados, setConvidados] = useState([])
  const [erro, setErro] = useState(null)
  const [busca, setBusca] = useState('')
  const [filtro, setFiltro] = useState('todos')
  const [painel, setPainel] = useState(null)
  const [aviso, setAviso] = useAviso()
  const [trocandoCodigo, setTrocandoCodigo] = useState(false)

  const carregar = useCallback(async () => {
    try {
      const [e, lista] = await Promise.all([api(`/api/eventos/${id}`), api(`/api/eventos/${id}/convidados`)])
      setEvento(e)
      setConvidados(lista)
      setErro(null)
    } catch (err) {
      setErro(err.message)
    }
  }, [id])

  useEffect(() => {
    carregar()
  }, [carregar])

  useAtualizacao(carregar, 15000)

  const fechar = useCallback(() => setPainel(null), [])

  function atualizarConvidado(c) {
    setConvidados((lista) => lista.map((x) => (x.id === c.id ? c : x)))
    setPainel(null)
  }

  function trocarConvidado(c) {
    setConvidados((lista) => lista.map((x) => (x.id === c.id ? c : x)))
  }

  async function alternarPresenca(c) {
    const chegadaEm = c.presente ? null : new Date().toISOString()
    trocarConvidado({ ...c, presente: !c.presente, chegadaEm })
    try {
      trocarConvidado(
        await api(`/api/eventos/${id}/convidados/${c.id}/presenca`, { metodo: c.presente ? 'DELETE' : 'POST' }),
      )
    } catch (err) {
      trocarConvidado(c)
      setAviso({ texto: err.message })
    }
  }

  async function apagarConvidado(c) {
    if (!window.confirm(`Apagar ${c.nome} da lista?`)) return
    setConvidados((lista) => lista.filter((x) => x.id !== c.id))
    try {
      await api(`/api/eventos/${id}/convidados/${c.id}`, { metodo: 'DELETE' })
      setAviso({ texto: `${c.nome} foi apagado da lista.` })
    } catch (err) {
      setConvidados((lista) => [...lista, c])
      setAviso({ texto: err.message })
    }
  }

  const acoes = (c) => ({
    esquerda: [
      c.presente
        ? { rotulo: 'Desfazer', cor: 'neutro', aoAgir: () => alternarPresenca(c) }
        : { rotulo: 'Chegou', cor: 'ok', aoAgir: () => alternarPresenca(c) },
    ],
    direita: [
      { rotulo: 'Apagar', cor: 'perigo', aoAgir: () => apagarConvidado(c) },
      { rotulo: 'Editar', cor: 'neutro', aoAgir: () => setPainel(c) },
    ],
  })

  async function novoCodigo() {
    if (!window.confirm('Gerar um novo código? Os seguranças que já entraram vão precisar digitar o código novo.')) return
    setTrocandoCodigo(true)
    try {
      setEvento(await api(`/api/eventos/${id}/codigo`, { metodo: 'POST' }))
      setAviso({ texto: 'Novo código gerado.' })
    } catch (err) {
      setAviso({ texto: err.message })
    }
    setTrocandoCodigo(false)
  }

  async function enviarCodigo() {
    const texto = `Código para entrar na lista de convidados de ${evento.nome}: ${evento.codigoAcesso}\n${window.location.origin}`
    if (navigator.share) {
      try {
        await navigator.share({ text: texto })
      } catch {
      }
      return
    }
    try {
      await navigator.clipboard.writeText(texto)
      setAviso({ texto: 'Código copiado. Cole no WhatsApp da equipe.' })
    } catch {
      setAviso({ texto: `Código: ${evento.codigoAcesso}` })
    }
  }

  async function apagarEvento() {
    if (!window.confirm(`Apagar "${evento.nome}" e toda a lista de convidados? Isso não pode ser desfeito.`)) return
    try {
      await api(`/api/eventos/${id}`, { metodo: 'DELETE' })
      navegar('/admin', { replace: true })
    } catch (err) {
      setAviso({ texto: err.message })
    }
  }

  if (!evento) {
    return (
      <main className="pt-seguro mx-auto max-w-2xl px-4">
        <Link to="/admin" className="-ml-1 flex min-h-11 w-fit items-center px-1 text-destaque">
          ‹ Eventos
        </Link>
        <div className="py-16 text-center text-tinta-2">{erro ? <Erro>{erro}</Erro> : <Girando />}</div>
      </main>
    )
  }

  const presentes = convidados.filter((c) => c.presente).length
  const visiveis = filtrar(convidados, busca, filtro)

  return (
    <main className="pt-seguro pb-seguro mx-auto min-h-dvh max-w-2xl px-4">
      <PuxarParaAtualizar aoAtualizar={carregar} />
      <div className="flex items-center justify-between">
        <Link to="/admin" className="-ml-1 flex min-h-11 items-center px-1 text-destaque">
          ‹ Eventos
        </Link>
        <button onClick={() => setPainel('editar')} className="min-h-11 px-1 text-destaque">
          Editar
        </button>
      </div>

      <header className="mt-2 mb-6">
        <p className="text-[15px] text-tinta-2">{TIPOS[evento.tipo]}</p>
        <h1 className="font-convite text-[40px] leading-[1.05] font-semibold text-balance">{evento.nome}</h1>
        <p className="mt-2 text-tinta-2">
          {dataPorExtenso(evento.dataHora)}
          {evento.local && <><br />{evento.local}</>}
        </p>
        {evento.observacoes && (
          <p className="mt-3 rounded-xl bg-cartao px-4 py-3 text-[15px] whitespace-pre-line">{evento.observacoes}</p>
        )}
      </header>

      <section className="rounded-2xl bg-cartao p-4" aria-label="Código para os seguranças">
        <p className="text-[15px] text-tinta-2">Código para os seguranças</p>
        <p className="mt-1 font-convite text-[44px] leading-none font-semibold tracking-[0.18em] text-destaque select-all">
          {evento.codigoAcesso}
        </p>
        <div className="mt-4 flex gap-2">
          <Botao variante="suave" onClick={enviarCodigo} className="flex-1">
            Enviar para a equipe
          </Botao>
          <Botao variante="texto" carregando={trocandoCodigo} onClick={novoCodigo}>
            Gerar novo
          </Botao>
        </div>
      </section>

      <section className="mt-6 rounded-2xl bg-cartao p-4" aria-label="Chegadas">
        <p className="mb-3">
          <span className="text-[22px] font-semibold tabular-nums">{presentes}</span>
          <span className="text-tinta-2"> de {convidados.length} chegaram</span>
        </p>
        <Progresso feitos={presentes} total={convidados.length} />
      </section>

      <div className="mt-6 flex gap-2">
        <Botao onClick={() => setPainel('adicionar')} className="flex-1">
          Adicionar nome
        </Botao>
        <Botao variante="suave" onClick={() => setPainel('importar')} className="flex-1">
          Colar lista
        </Botao>
      </div>

      <div className="mt-8 space-y-3">
        <h2 className="text-[22px] font-bold">Convidados</h2>
        <Busca valor={busca} aoMudar={setBusca} placeholder="Buscar convidado" />
        <Segmentos rotulo="Mostrar" opcoes={FILTROS} valor={filtro} aoMudar={setFiltro} />
      </div>

      <div className="mt-3">
        {convidados.length === 0 ? (
          <p className="rounded-2xl bg-cartao px-4 py-8 text-center text-tinta-2">
            A lista está vazia. Adicione os convidados um a um ou cole a lista inteira de uma vez.
          </p>
        ) : visiveis.length === 0 ? (
          <p className="px-4 py-8 text-center text-tinta-2">Ninguém encontrado.</p>
        ) : (
          <ListaConvidados convidados={visiveis} aoTocar={(c) => setPainel(c)} acoes={acoes} />
        )}
      </div>

      <Botao variante="perigo" onClick={apagarEvento} className="mt-12 mb-4 w-full">
        Apagar evento
      </Botao>

      <Painel aberto={painel === 'editar'} aoFechar={fechar} titulo="Editar evento">
        <FormEvento
          evento={evento}
          aoSalvar={(e) => {
            setEvento(e)
            setPainel(null)
          }}
        />
      </Painel>

      <Painel aberto={painel === 'adicionar'} aoFechar={fechar} titulo="Adicionar convidado">
        <FormConvidado
          eventoId={id}
          textoBotao="Adicionar à lista"
          aoSalvar={(c) => {
            setConvidados((lista) => [...lista, c])
            setPainel(null)
            setAviso({ texto: `${c.nome} foi adicionado.` })
          }}
        />
      </Painel>

      <Painel aberto={painel === 'importar'} aoFechar={fechar} titulo="Colar lista de convidados">
        <ImportarLista
          eventoId={id}
          aoSalvar={(novos) => {
            setConvidados((lista) => [...lista, ...novos])
            setPainel(null)
            setAviso({ texto: `${novos.length} convidados adicionados.` })
          }}
        />
      </Painel>

      <Painel aberto={typeof painel === 'object' && painel !== null} aoFechar={fechar} titulo={painel?.nome || ''}>
        {painel && typeof painel === 'object' && (
          <PainelConvidado
            key={painel.id}
            eventoId={id}
            convidado={painel}
            podeEditar
            aoMudar={atualizarConvidado}
            aoApagar={(c) => {
              setConvidados((lista) => lista.filter((x) => x.id !== c.id))
              setPainel(null)
            }}
          />
        )}
      </Painel>

      <Aviso texto={aviso?.texto} />
    </main>
  )
}

function ImportarLista({ eventoId, aoSalvar }) {
  const [texto, setTexto] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(null)
  const linhas = texto.split('\n').map((l) => l.trim()).filter(Boolean)

  async function salvar(e) {
    e.preventDefault()
    setCarregando(true)
    setErro(null)
    try {
      aoSalvar(await api(`/api/eventos/${eventoId}/convidados/lote`, { metodo: 'POST', corpo: { linhas } }))
    } catch (err) {
      setErro(err.message)
      setCarregando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="space-y-4 pb-2">
      <p className="text-[15px] text-tinta-2">
        Um nome por linha. Para anotar algo, use ponto e vírgula depois do nome, por exemplo: Maria Souza; mesa 4
      </p>
      <Campo
        rotulo="Lista"
        multilinha
        rows={10}
        autoFocus
        placeholder={'Ana Paula Ribeiro\nCarlos Mendes; mesa 2\nFernanda Lima'}
        value={texto}
        onChange={(e) => setTexto(e.target.value)}
      />
      <Erro>{erro}</Erro>
      <Botao type="submit" carregando={carregando} disabled={linhas.length === 0} className="w-full">
        {linhas.length === 0
          ? 'Adicionar convidados'
          : `Adicionar ${linhas.length} ${linhas.length === 1 ? 'convidado' : 'convidados'}`}
      </Botao>
    </form>
  )
}
