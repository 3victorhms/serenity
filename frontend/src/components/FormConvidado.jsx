import { useState } from 'react'
import { api } from '../api.js'
import { Botao, Campo, Erro } from './ui.jsx'

/** Adicionar uma pessoa. Na portaria ela já entra como "chegou". */
export default function FormConvidado({ eventoId, nomeInicial = '', textoBotao, aoSalvar }) {
  const [nome, setNome] = useState(nomeInicial)
  const [observacao, setObservacao] = useState('')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(null)

  async function salvar(e) {
    e.preventDefault()
    setCarregando(true)
    setErro(null)
    try {
      aoSalvar(
        await api(`/api/eventos/${eventoId}/convidados`, { metodo: 'POST', corpo: { nome, observacao } }),
      )
    } catch (err) {
      setErro(err.message)
      setCarregando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="space-y-4 pb-2">
      <Campo
        rotulo="Nome completo"
        required
        autoFocus
        maxLength={150}
        autoCapitalize="words"
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
      <Campo
        rotulo="Observação"
        maxLength={300}
        placeholder="Ex.: acompanhante da Maria Souza"
        value={observacao}
        onChange={(e) => setObservacao(e.target.value)}
      />
      <Erro>{erro}</Erro>
      <Botao type="submit" carregando={carregando} className="w-full">
        {textoBotao}
      </Botao>
    </form>
  )
}
