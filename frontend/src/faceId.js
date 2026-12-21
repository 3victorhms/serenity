import {
  browserSupportsWebAuthn,
  platformAuthenticatorIsAvailable,
  startAuthentication,
  startRegistration,
} from '@simplewebauthn/browser'
import { api, ErroApi } from './api.js'

const CHAVE_ATIVADO = 'serenity.faceid'
const CHAVE_DISPENSADO = 'serenity.faceid.dispensado'
const VALIDADE_PEDIDO_MS = 4 * 60 * 1000

export class FaceIdCancelado extends Error {}

function ler(chave) {
  try {
    return localStorage.getItem(chave) === '1'
  } catch {
    return false
  }
}

function gravar(chave) {
  try {
    localStorage.setItem(chave, '1')
  } catch {
  }
}

function apagar(chave) {
  try {
    localStorage.removeItem(chave)
  } catch {
  }
}

export const faceIdAtivadoAqui = () => ler(CHAVE_ATIVADO)
export const faceIdDispensado = () => ler(CHAVE_DISPENSADO)
export const dispensarFaceId = () => gravar(CHAVE_DISPENSADO)

export async function aparelhoTemFaceId() {
  if (!browserSupportsWebAuthn()) return false
  try {
    return await platformAuthenticatorIsAvailable()
  } catch {
    return false
  }
}

function cancelou(err) {
  return err?.name === 'NotAllowedError' || err?.name === 'AbortError'
}

function nomeDoAparelho() {
  const ua = navigator.userAgent
  if (/iPhone/.test(ua)) return 'iPhone'
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad'
  if (/Android/.test(ua)) return 'Android'
  if (/Macintosh/.test(ua)) return 'Mac'
  if (/Windows/.test(ua)) return 'Windows'
  return 'Aparelho'
}

async function pedir(caminho) {
  const r = await api(caminho, { metodo: 'POST' })
  return { ...r, em: Date.now() }
}

const vencido = (pedido) => !pedido || Date.now() - pedido.em > VALIDADE_PEDIDO_MS

export const prepararEntrada = () => pedir('/api/auth/chave/opcoes')
export const prepararAtivacao = () => pedir('/api/chaves/opcoes')

export async function entrarComFaceId(preparado) {
  const { pedido, opcoes } = vencido(preparado) ? await prepararEntrada() : preparado
  let resposta
  try {
    resposta = await startAuthentication({ optionsJSON: opcoes })
  } catch (err) {
    if (cancelou(err)) throw new FaceIdCancelado()
    throw new Error('Não deu para usar o Face ID neste aparelho. Entre com e-mail e senha.')
  }
  try {
    const r = await api(`/api/auth/chave?pedido=${encodeURIComponent(pedido)}`, { metodo: 'POST', corpo: resposta })
    gravar(CHAVE_ATIVADO)
    return r
  } catch (err) {
    if (err instanceof ErroApi && err.status === 401) apagar(CHAVE_ATIVADO)
    throw err
  }
}

export async function ativarFaceId(preparado) {
  const { pedido, opcoes } = vencido(preparado) ? await prepararAtivacao() : preparado
  let credencial
  try {
    credencial = await startRegistration({ optionsJSON: opcoes })
  } catch (err) {
    if (err?.name === 'InvalidStateError') {
      gravar(CHAVE_ATIVADO)
      return
    }
    if (cancelou(err)) throw new FaceIdCancelado()
    throw new Error('Não deu para ativar o Face ID neste aparelho.')
  }
  await api(`/api/chaves?pedido=${encodeURIComponent(pedido)}`, {
    metodo: 'POST',
    corpo: { credential: credencial, label: nomeDoAparelho() },
  })
  gravar(CHAVE_ATIVADO)
}
