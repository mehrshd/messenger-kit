
import 'dotenv/config'
import mysql2 from 'mysql2/promise'

const dataBase = mysql2.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  port: Number(process.env.DB_PORT ?? 3306),
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,

  timezone: 'Z',

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
})

export async function connectMariaDB(): Promise<void> {
  if (!process.env.DB_HOST || !process.env.DB_USER || !process.env.DB_NAME) {
    throw new Error('MariaDB environment variables are missing')
  }

  await dataBase.query('SELECT 1')
  console.log('MariaDB connected successfully')
}

export default dataBase