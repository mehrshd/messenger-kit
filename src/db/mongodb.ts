
import 'dotenv/config'
import { MongoClient, type Db } from 'mongodb'

let client: MongoClient | null = null
let database: Db | null = null

async function connectMongo(): Promise<Db> {
  const uri = process.env.MONGO_URI
  const dbName = process.env.MONGO_DB

  if (!uri || !dbName) {
    throw new Error('MongoDB environment variables are missing')
  }

  const mongoClient = new MongoClient(uri)

  try {
    await mongoClient.connect()

    const db = mongoClient.db(dbName)

    await db.command({ ping: 1 })

    client = mongoClient
    database = db

    console.log('MongoDB connected successfully')

    return db
  } catch (error) {
    await mongoClient.close()
    throw error
  }
}

function getMongoDb(): Db {
  if (!database) {
    throw new Error('MongoDB is not connected')
  }

  return database
}

async function closeMongo(): Promise<void> {
  if (client) {
    await client.close()
    client = null
    database = null
  }
}

export {
  connectMongo,
  getMongoDb,
  closeMongo
}