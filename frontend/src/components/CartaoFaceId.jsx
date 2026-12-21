import { useEffect, useState } from 'react'
import {
  FaceIdCancelado,
  aparelhoTemFaceId,
  ativarFaceId,
  dispensarFaceId,
  faceIdAtivadoAqui,
  faceIdDispensado,
  prepararAtivacao,
} from '../faceId.js'
import { Botao, Erro } from './ui.jsx'

export default function CartaoFaceId({ aoAtivar }) {
  const [visivel, setVisivel] = useState(false)
  const [preparado, setPreparado] = useState(null)
  const [ativando, setAtivando] = useState(false)
  const [erro, setErro] = useState(null)

  useEffect(() => {
    if (faceIdAtivadoAqui() || faceIdDispensado()) return
    let ativo = true
    aparelhoTemFaceId().then((tem) => {
      if (!ativo || !tem) return
      setVisivel(true)
      prepararAtivacao()
        .then((p) => ativo && setPreparado(p))
        .catch(() => {})
    })
    return () => {
      ativo = false
    }
  }, [])

  if (!visivel) return null

  async function ativar() {
    setAtivando(true)
    setErro(null)
    const pedido = preparado
    setPreparado(null)
    try {
      await ativarFaceId(pedido)
      setVisivel(false)
      aoAtivar?.()
    } catch (err) {
      if (!(err instanceof FaceIdCancelado)) setErro(err.message)
      setAtivando(false)
      prepararAtivacao()
        .then(setPreparado)
        .catch(() => {})
    }
  }

  function agoraNao() {
    dispensarFaceId()
    setVisivel(false)
  }

  return (
    <section className="mb-8 rounded-2xl bg-cartao px-5 py-5">
      <p className="text-[17px] font-semibold">Entre com Face ID</p>
      <p className="mt-1 text-[15px] text-tinta-2">
        Na próxima vez, entre neste aparelho sem digitar e-mail e senha.
      </p>
      {erro && <div className="mt-3"><Erro>{erro}</Erro></div>}
      <div className="mt-4 flex gap-3">
        <Botao onClick={ativar} carregando={ativando} className="flex-1">
          Ativar Face ID
        </Botao>
        <Botao variante="texto" onClick={agoraNao} disabled={ativando}>
          Agora não
        </Botao>
      </div>
    </section>
  )
}
