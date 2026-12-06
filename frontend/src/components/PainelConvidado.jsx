import { useState } from 'react'
import { api } from '../api.js'
import { hora } from '../util.js'
import { Botao, Campo, Erro } from './ui.jsx'

/**
 * Detalhes de um convidado. A cerimonialista edita e apaga;
 * todos podem marcar ou desfazer a chegada.
 */
export default function PainelConvidado({ eventoId, convidado, podeEditar, aoMudar, aoApagar }) {
  const [nome, setNome] = useState(convidado.nome)
  const [observacao, setObservacao] = useState(convidado.observacao || '')
  const [ocupado, setOcupado] = useState(null)
  const [erro, setErro] = useState(null)
  const base = `/api/eventos/${eventoId}/convidados/${convidado.id}`

  async function executar(acao, fn) {
    setOcupado(acao)
    setErro(null)
    try {
      await fn()
    } catch (err) {
      setErro(err.message)
      setOcupado(null)
    }
  }

  const salvar = (e) => {
    e.preventDefault()
    executar('salvar', async () => aoMudar(await api(base, { metodo: 'PUT', corpo: { nome, observacao } })))
  }

  const alternarPresenca = () =>
    executar('presenca', async () =>
      aoMudar(await api(`${base}/presenca`, { metodo: convidado.presente ? 'DELETE' : 'POST' })),
    )

  const apagar = () => {
    if (!window.confirm(`Apagar ${convidado.nome} da lista?`)) return
    executar('apagar', async () => {
      await api(base, { metodo: 'DELETE' })
      aoApagar(convidado)
    })
  }

  return (
    <div className="space-y-5 pb-2">
      <p className="rounded-xl bg-cartao px-4 py-3 text-tinta-2">
        {convidado.presente ? `Chegou às ${hora(convidado.chegadaEm)}.` : 'Ainda não chegou.'}
        {convidado.adicionadoNaEntrada && ' Foi adicionado na entrada pelo segurança.'}
      </p>

      <Botao
        variante={convidado.presente ? 'suave' : 'principal'}
        carregando={ocupado === 'presenca'}
        onClick={alternarPresenca}
        className="w-full"
      >
        {convidado.presente ? 'Desfazer chegada' : 'Marcar que chegou'}
      </Botao>

      {podeEditar && (
        <form onSubmit={salvar} className="space-y-4 border-t border-linha pt-5">
          <Campo rotulo="Nome" required maxLength={150} value={nome} onChange={(e) => setNome(e.target.value)} />
          <Campo
            rotulo="Observação"
            maxLength={300}
            placeholder="Ex.: mesa 4, acompanhante da Maria"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
          />
          <Botao type="submit" variante="suave" carregando={ocupado === 'salvar'} className="w-full">
            Salvar alterações
          </Botao>
        </form>
      )}

      <Erro>{erro}</Erro>

      {podeEditar && (
        <Botao variante="perigo" carregando={ocupado === 'apagar'} onClick={apagar} className="w-full">
          Apagar da lista
        </Botao>
      )}
    </div>
  )
}
