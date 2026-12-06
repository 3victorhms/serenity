import { useState } from 'react'
import { api } from '../api.js'
import { TIPOS, paraCampoData } from '../util.js'
import { Botao, Campo, Erro } from './ui.jsx'

/** Criar ou editar um evento. `evento` vazio = novo. */
export default function FormEvento({ evento, aoSalvar }) {
  const [nome, setNome] = useState(evento?.nome || '')
  const [tipo, setTipo] = useState(evento?.tipo || 'CASAMENTO')
  const [dataHora, setDataHora] = useState(paraCampoData(evento?.dataHora))
  const [local, setLocal] = useState(evento?.local || '')
  const [observacoes, setObservacoes] = useState(evento?.observacoes || '')
  const [carregando, setCarregando] = useState(false)
  const [erro, setErro] = useState(null)

  async function salvar(e) {
    e.preventDefault()
    setCarregando(true)
    setErro(null)
    try {
      const corpo = { nome, tipo, dataHora: dataHora || null, local, observacoes }
      const salvo = evento
        ? await api(`/api/eventos/${evento.id}`, { metodo: 'PUT', corpo })
        : await api('/api/eventos', { metodo: 'POST', corpo })
      aoSalvar(salvo)
    } catch (err) {
      setErro(err.message)
      setCarregando(false)
    }
  }

  return (
    <form onSubmit={salvar} className="space-y-4 pb-2">
      <Campo
        rotulo="Nome do evento"
        placeholder="Casamento Ana e Pedro"
        required
        maxLength={120}
        value={nome}
        onChange={(e) => setNome(e.target.value)}
      />
      <label className="block">
        <span className="mb-1.5 block px-1 text-[15px] text-tinta-2">Tipo</span>
        <select
          value={tipo}
          onChange={(e) => setTipo(e.target.value)}
          className="w-full appearance-none rounded-xl bg-cartao px-4 py-3 text-tinta ring-1 ring-linha outline-none focus:ring-2 focus:ring-destaque"
        >
          {Object.entries(TIPOS).map(([valor, texto]) => (
            <option key={valor} value={valor}>
              {texto}
            </option>
          ))}
        </select>
      </label>
      <Campo
        rotulo="Data e hora"
        type="datetime-local"
        required
        value={dataHora}
        onChange={(e) => setDataHora(e.target.value)}
      />
      <Campo
        rotulo="Local"
        placeholder="Espaço Jardim, Timóteo"
        maxLength={200}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
      />
      <Campo
        rotulo="Observações para a equipe"
        multilinha
        maxLength={1000}
        placeholder="Ex.: crianças até 6 anos não precisam estar na lista"
        value={observacoes}
        onChange={(e) => setObservacoes(e.target.value)}
      />
      <Erro>{erro}</Erro>
      <Botao type="submit" carregando={carregando} className="w-full">
        {evento ? 'Salvar alterações' : 'Criar evento'}
      </Botao>
    </form>
  )
}
