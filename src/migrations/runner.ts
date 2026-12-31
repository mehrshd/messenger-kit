import 'dotenv/config'
import { readdir, readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'

import dataBase, { connectMariaDB } from '../db.js'
import {
  connectMongo,
  getMongoDb,
  closeMongo,
} from '../db/mongodb.js'

const migrationRoot = fileURLToPath(
  new URL('../../../../migrations/', import.meta.url)
)

const mariaDBPath = `${migrationRoot}mariadb/`
const mongoDBPath = `${migrationRoot}mongodb/`

async function getMigrationFiles(
  directory: string,
  extension: string
): Promise<string[]> {
  const files = await readdir(directory)

  return files
    .filter((file) => file.endsWith(extension))
    .sort()
}

async function runMariaDBMigrations(): Promise<void> {
  await dataBase.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      migration_id VARCHAR(255) NOT NULL,
      applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
      PRIMARY KEY (migration_id)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
  `)

  const [rows] = await dataBase.query(
    'SELECT migration_id FROM schema_migrations'
  )

  const applied = new Set(
    (rows as Array<{ migration_id: string }>).map(
      (row) => row.migration_id
    )
  )

  const files = await getMigrationFiles(mariaDBPath, '.sql')

  console.log('\nMariaDB migrations:')

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`  [applied] ${file}`)
      continue
    }

    const sql = await readFile(`${mariaDBPath}${file}`, 'utf8')
    const statements = sql
      .split(';')
      .map((statement) => statement.trim())
      .filter(Boolean)

    console.log(`  [running] ${file}`)

    for (const statement of statements) {
      await dataBase.query(statement)
    }

    await dataBase.execute(
      'INSERT INTO schema_migrations (migration_id) VALUES (?)',
      [file]
    )

    console.log(`  [success] ${file}`)
  }
}

async function runMongoDBMigrations(): Promise<void> {
  const db = getMongoDb()
  const history = db.collection('_migrations')

  await history.createIndex(
    { migration_id: 1 },
    { unique: true, name: 'migration_id_unique' }
  )

  const records = await history
    .find({}, { projection: { migration_id: 1 } })
    .toArray()

  const applied = new Set(
    records.map((record) => String(record.migration_id))
  )

  const files = await getMigrationFiles(mongoDBPath, '.js')

  console.log('\nMongoDB migrations:')

  for (const file of files) {
    if (applied.has(file)) {
      console.log(`  [applied] ${file}`)
      continue
    }

    console.log(`  [running] ${file}`)

    const module = await import(
      pathToFileURL(`${mongoDBPath}${file}`).href
    )

    if (typeof module.up !== 'function') {
      throw new Error(`Migration ${file} must export an up(db) function`)
    }

    await module.up(db)

    await history.insertOne({
      migration_id: file,
      applied_at: new Date(),
    })

    console.log(`  [success] ${file}`)
  }
}

export async function runMigrations(): Promise<void> {
  try {
    await connectMariaDB()
    await connectMongo()

    await runMariaDBMigrations()
    await runMongoDBMigrations()

    console.log('\nAll migrations completed.')
  } finally {
    await Promise.allSettled([
      dataBase.end(),
      closeMongo(),
    ])
  }
}

export async function showMigrationStatus(): Promise<void> {
  try {
    await connectMariaDB()
    await connectMongo()

    const [mariaRows] = await dataBase.query(
      'SELECT migration_id FROM schema_migrations'
    ).catch(() => [[]])

    const mariaApplied = new Set(
      (mariaRows as Array<{ migration_id: string }>).map(
        (row) => row.migration_id
      )
    )

    const mongoDb = getMongoDb()
    const mongoHistory = mongoDb.collection('_migrations')

    const mongoRecords = await mongoHistory
      .find({}, { projection: { migration_id: 1 } })
      .toArray()

    const mongoApplied = new Set(
      mongoRecords.map((record) => String(record.migration_id))
    )

    console.log('\nMariaDB:')

    for (const file of await getMigrationFiles(mariaDBPath, '.sql')) {
      console.log(`  [${mariaApplied.has(file) ? 'applied' : 'pending'}] ${file}`)
    }

    console.log('\nMongoDB:')

    for (const file of await getMigrationFiles(mongoDBPath, '.js')) {
      console.log(`  [${mongoApplied.has(file) ? 'applied' : 'pending'}] ${file}`)
    }
  } finally {
    await Promise.allSettled([
      dataBase.end(),
      closeMongo(),
    ])
  }
}
