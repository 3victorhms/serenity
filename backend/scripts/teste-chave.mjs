import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto'

const API = process.env.API || 'http://localhost:8080'
const ORIGEM = process.env.ORIGEM || 'http://localhost:5173'
const EMAIL = process.env.ADMIN_EMAIL
const SENHA = process.env.ADMIN_PASSWORD

if (!EMAIL || !SENHA) {
  console.error('defina ADMIN_EMAIL e ADMIN_PASSWORD')
  process.exit(2)
}

let falhas = 0

function conferir(descricao, ok, detalhe = '') {
  if (ok) {
    console.log(`ok   ${descricao}`)
  } else {
    console.log(`FALHOU ${descricao} ${detalhe}`)
    falhas++
  }
}

async function req(metodo, caminho, { token, corpo } = {}) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const resposta = await fetch(API + caminho, {
    method: metodo,
    headers,
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
  })
  const texto = await resposta.text()
  let dados = null
  try {
    dados = texto ? JSON.parse(texto) : null
  } catch {
  }
  return { status: resposta.status, dados, texto }
}

const b64url = (buf) => Buffer.from(buf).toString('base64url')
const sha256 = (buf) => createHash('sha256').update(buf).digest()

function cbor(valor) {
  const cabecalho = (tipo, n) => {
    if (n < 24) return Buffer.from([(tipo << 5) | n])
    if (n < 256) return Buffer.from([(tipo << 5) | 24, n])
    if (n < 65536) return Buffer.from([(tipo << 5) | 25, n >> 8, n & 255])
    const b = Buffer.alloc(5)
    b[0] = (tipo << 5) | 26
    b.writeUInt32BE(n, 1)
    return b
  }
  if (Number.isInteger(valor)) return valor >= 0 ? cabecalho(0, valor) : cabecalho(1, -1 - valor)
  if (Buffer.isBuffer(valor)) return Buffer.concat([cabecalho(2, valor.length), valor])
  if (typeof valor === 'string') {
    const b = Buffer.from(valor, 'utf8')
    return Buffer.concat([cabecalho(3, b.length), b])
  }
  if (Array.isArray(valor)) return Buffer.concat([cabecalho(4, valor.length), ...valor.map(cbor)])
  if (valor instanceof Map) {
    const partes = [cabecalho(5, valor.size)]
    for (const [k, v] of valor) partes.push(cbor(k), cbor(v))
    return Buffer.concat(partes)
  }
  throw new Error('tipo não suportado no CBOR')
}

function novoAparelho(rpId) {
  const { publicKey, privateKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const jwk = publicKey.export({ format: 'jwk' })
  return {
    rpId,
    privateKey,
    spki: publicKey.export({ format: 'der', type: 'spki' }),
    credencialId: randomBytes(16),
    contador: 0,
    cose: cbor(
      new Map([
        [1, 2],
        [3, -7],
        [-1, 1],
        [-2, Buffer.from(jwk.x, 'base64url')],
        [-3, Buffer.from(jwk.y, 'base64url')],
      ]),
    ),
  }
}

function dadosDoAutenticador(aparelho, flags, extra = Buffer.alloc(0)) {
  const contador = Buffer.alloc(4)
  contador.writeUInt32BE(aparelho.contador)
  return Buffer.concat([sha256(aparelho.rpId), Buffer.from([flags]), contador, extra])
}

function criar(aparelho, opcoes, origem = ORIGEM) {
  const clientDataJSON = Buffer.from(
    JSON.stringify({ type: 'webauthn.create', challenge: opcoes.challenge, origin: origem, crossOrigin: false }),
  )
  const tamanhoId = Buffer.alloc(2)
  tamanhoId.writeUInt16BE(aparelho.credencialId.length)
  const authData = dadosDoAutenticador(
    aparelho,
    0x45,
    Buffer.concat([Buffer.alloc(16), tamanhoId, aparelho.credencialId, aparelho.cose]),
  )
  const attestationObject = cbor(
    new Map([
      ['fmt', 'none'],
      ['attStmt', new Map()],
      ['authData', authData],
    ]),
  )
  return {
    id: b64url(aparelho.credencialId),
    rawId: b64url(aparelho.credencialId),
    response: {
      clientDataJSON: b64url(clientDataJSON),
      attestationObject: b64url(attestationObject),
      transports: ['internal', 'hybrid'],
      publicKeyAlgorithm: -7,
      publicKey: b64url(aparelho.spki),
      authenticatorData: b64url(authData),
    },
    type: 'public-key',
    clientExtensionResults: { credProps: { rk: true } },
    authenticatorAttachment: 'platform',
  }
}

function assinar(aparelho, opcoes, userHandle, origem = ORIGEM) {
  aparelho.contador++
  const clientDataJSON = Buffer.from(
    JSON.stringify({ type: 'webauthn.get', challenge: opcoes.challenge, origin: origem, crossOrigin: false }),
  )
  const authData = dadosDoAutenticador(aparelho, 0x05)
  const assinatura = sign('sha256', Buffer.concat([authData, sha256(clientDataJSON)]), aparelho.privateKey)
  return {
    id: b64url(aparelho.credencialId),
    rawId: b64url(aparelho.credencialId),
    response: {
      authenticatorData: b64url(authData),
      clientDataJSON: b64url(clientDataJSON),
      signature: b64url(assinatura),
      userHandle,
    },
    type: 'public-key',
    clientExtensionResults: {},
    authenticatorAttachment: 'platform',
  }
}

let r = await req('POST', '/api/auth/admin', { corpo: { email: EMAIL, senha: SENHA } })
conferir('login com senha', r.status === 200, r.texto)
const tokenSenha = r.dados?.token

r = await req('POST', '/api/chaves/opcoes')
conferir('ativar Face ID sem login é bloqueado', r.status === 401, `(${r.status})`)

r = await req('POST', '/api/chaves/opcoes', { token: tokenSenha })
conferir('opções de cadastro', r.status === 200 && r.dados?.pedido && r.dados?.opcoes?.challenge, r.texto)
const cadastro = r.dados
const rpId = cadastro.opcoes.rp.id
conferir('domínio da chave vem do endereço do site', rpId === new URL(ORIGEM).hostname, rpId)
conferir('cadastro exige Face ID/senha do aparelho', cadastro.opcoes.authenticatorSelection?.userVerification === 'required')
conferir('cadastro pede chave guardada no aparelho', cadastro.opcoes.authenticatorSelection?.residentKey === 'required')
const userHandle = cadastro.opcoes.user.id

const aparelho = novoAparelho(rpId)
const credencial = criar(aparelho, cadastro.opcoes)

r = await req('POST', `/api/chaves?pedido=${cadastro.pedido}`, {
  token: tokenSenha,
  corpo: { credential: credencial, label: 'Aparelho de teste' },
})
conferir('ativar Face ID', r.status === 204, `(${r.status}) ${r.texto}`)

r = await req('POST', `/api/chaves?pedido=${cadastro.pedido}`, {
  token: tokenSenha,
  corpo: { credential: credencial, label: 'Aparelho de teste' },
})
conferir('o mesmo pedido de cadastro não vale duas vezes', r.status === 400, `(${r.status})`)

r = await req('POST', '/api/chaves/opcoes', { token: tokenSenha })
const outroAparelho = novoAparelho(rpId)
r = await req('POST', `/api/chaves?pedido=${r.dados.pedido}`, {
  token: tokenSenha,
  corpo: { credential: criar(outroAparelho, r.dados.opcoes, 'https://site-falso.com'), label: 'Falso' },
})
conferir('cadastro vindo de outro site é recusado', r.status === 400, `(${r.status})`)

r = await req('POST', '/api/auth/chave/opcoes')
conferir('opções de entrada', r.status === 200 && r.dados?.opcoes?.rpId === rpId, r.texto)
conferir('entrada exige Face ID/senha do aparelho', r.dados?.opcoes?.userVerification === 'required')
let entrada = r.dados

r = await req('POST', `/api/auth/chave?pedido=${entrada.pedido}`, {
  corpo: assinar(aparelho, entrada.opcoes, userHandle, 'https://site-falso.com'),
})
conferir('entrada vinda de outro site é recusada', r.status === 401, `(${r.status})`)

r = await req('POST', '/api/auth/chave/opcoes')
entrada = r.dados
r = await req('POST', `/api/auth/chave?pedido=${entrada.pedido}`, {
  corpo: assinar(outroAparelho, entrada.opcoes, userHandle),
})
conferir('chave que não foi ativada é recusada', r.status === 401, `(${r.status})`)

r = await req('POST', '/api/auth/chave/opcoes')
entrada = r.dados
r = await req('POST', `/api/auth/chave?pedido=${entrada.pedido}`, { corpo: assinar(aparelho, entrada.opcoes, userHandle) })
conferir('entrar com Face ID', r.status === 200 && r.dados?.perfil === 'ADMIN' && r.dados?.token, `(${r.status}) ${r.texto}`)
const tokenFaceId = r.dados?.token

r = await req('POST', `/api/auth/chave?pedido=${entrada.pedido}`, { corpo: assinar(aparelho, entrada.opcoes, userHandle) })
conferir('o mesmo pedido de entrada não vale duas vezes', r.status === 400, `(${r.status})`)

r = await req('GET', '/api/eventos', { token: tokenFaceId })
conferir('token do Face ID abre a lista de eventos', r.status === 200, `(${r.status})`)

console.log()
if (falhas > 0) {
  console.log(`${falhas} teste(s) do Face ID falharam.`)
  process.exit(1)
}
console.log('Todos os testes do Face ID passaram.')
