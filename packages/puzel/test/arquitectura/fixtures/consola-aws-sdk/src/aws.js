// Clientes de AWS. Los recursos (bucket, cola, tabla, función, user pool) se crearon a mano en la consola de AWS:
// el código solo conoce sus nombres por variables de entorno.
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'
import { SQSClient, SendMessageCommand } from '@aws-sdk/client-sqs'
import { LambdaClient, InvokeCommand } from '@aws-sdk/client-lambda'
import { DynamoDBClient } from '@aws-sdk/client-dynamodb'
import { DynamoDBDocumentClient, PutCommand, GetCommand } from '@aws-sdk/lib-dynamodb'
import { SESClient, SendEmailCommand } from '@aws-sdk/client-ses'

const region = process.env.AWS_REGION
const s3 = new S3Client({ region })
const sqs = new SQSClient({ region })
const lambda = new LambdaClient({ region })
const db = DynamoDBDocumentClient.from(new DynamoDBClient({ region }))
const ses = new SESClient({ region })

export async function urlParaSubirFoto(clave, tipo) {
  const orden = new PutObjectCommand({ Bucket: process.env.FOTOS_BUCKET, Key: clave, ContentType: tipo })
  return getSignedUrl(s3, orden, { expiresIn: 300 })
}

export async function guardarPedido(pedido) {
  await db.send(new PutCommand({ TableName: process.env.PEDIDOS_TABLE, Item: pedido, ConditionExpression: 'attribute_not_exists(id)' }))
}

export async function leerPedido(id) {
  const r = await db.send(new GetCommand({ TableName: process.env.PEDIDOS_TABLE, Key: { id } }))
  return r.Item ?? null
}

export async function encolarPedido(pedido) {
  await sqs.send(new SendMessageCommand({ QueueUrl: process.env.PEDIDOS_QUEUE_URL, MessageBody: JSON.stringify(pedido) }))
}

export async function pedirFactura(pedido) {
  await lambda.send(new InvokeCommand({ FunctionName: process.env.FACTURA_FUNCTION, InvocationType: 'Event', Payload: Buffer.from(JSON.stringify(pedido)) }))
}

export async function avisarPorCorreo(para, asunto, texto) {
  await ses.send(new SendEmailCommand({
    Source: process.env.CORREO_DESDE,
    Destination: { ToAddresses: [para] },
    Message: { Subject: { Data: asunto }, Body: { Text: { Data: texto } } },
  }))
}
