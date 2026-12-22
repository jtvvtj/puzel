import { CognitoJwtVerifier } from 'aws-jwt-verify'

const verificador = CognitoJwtVerifier.create({
  userPoolId: process.env.COGNITO_USER_POOL_ID,
  tokenUse: 'access',
  clientId: process.env.COGNITO_CLIENT_ID,
})

export async function exigirSesion(req, res, next) {
  try {
    req.usuario = await verificador.verify((req.headers.authorization ?? '').replace(/^Bearer /, ''))
    next()
  } catch {
    res.status(401).json({ error: 'sin sesión' })
  }
}
