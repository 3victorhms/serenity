// Endereço da API. No Render, defina VITE_API_URL no Static Site.
const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:8080').replace(/\/+$/, '')

const CHAVE_SESSAO = 'serenity.sessao'
const CHAVE_AVISO = 'serenity.aviso'

export class ErroApi extends Error {
  constructor(mensagem, status) {
    super(mensagem)
    this.status = status
  }
}

export function lerSessao() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_SESSAO)) || null
  } catch {
    return null
  }
}

export function salvarSessao(sessao) {
  try {
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify(sessao))
  } catch {
    // modo privado do Safari pode bloquear; a sessão vale só nesta aba
  }
  sessaoEmMemoria = sessao
}

let sessaoEmMemoria = null

function sessaoAtual() {
  return lerSessao() || sessaoEmMemoria
}

export function sair() {
  try {
    localStorage.removeItem(CHAVE_SESSAO)
  } catch {
    /* ignora */
  }
  sessaoEmMemoria = null
}

/** Mensagem para mostrar na tela de entrada depois de sair (ex.: código trocado). */
export function guardarAviso(texto) {
  try {
    sessionStorage.setItem(CHAVE_AVISO, texto)
  } catch {
    /* ignora */
  }
}

export function pegarAviso() {
  try {
    const texto = sessionStorage.getItem(CHAVE_AVISO)
    sessionStorage.removeItem(CHAVE_AVISO)
    return texto
  } catch {
    return null
  }
}

export async function api(caminho, { metodo = 'GET', corpo } = {}) {
  const sessao = sessaoAtual()
  const headers = { 'Content-Type': 'application/json' }
  if (sessao?.token) headers.Authorization = `Bearer ${sessao.token}`

  let resposta
  try {
    resposta = await fetch(BASE + caminho, {
      method: metodo,
      headers,
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi('Sem conexão com o servidor. Confira a internet e tente de novo.', 0)
  }

  if (resposta.status === 204) return null

  let dados = null
  try {
    dados = await resposta.json()
  } catch {
    /* resposta sem corpo */
  }

  if (!resposta.ok) {
    const mensagem = dados?.mensagem || 'Algo deu errado. Tente de novo.'
    // Sessão vencida ou código trocado: volta para a tela de entrada
    if (resposta.status === 401 && sessao?.token) {
      const destino = sessao.perfil === 'ADMIN' ? '/admin/entrar' : '/'
      sair()
      guardarAviso(
        sessao.perfil === 'ADMIN' ? 'Sua sessão terminou. Entre de novo.' : mensagem,
      )
      window.location.assign(destino)
    }
    throw new ErroApi(mensagem, resposta.status)
  }
  return dados
}
