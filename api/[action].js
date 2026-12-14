import pg from 'pg'
import { createHandler } from '../server.mjs'
const pool=process.env.DATABASE_URL?new pg.Pool({
 connectionString:process.env.DATABASE_URL,max:3,connectionTimeoutMillis:10000,allowExitOnIdle:true
}):null
pool?.on('error',err=>console.error('Connection interrupted',err.code))
export default createHandler(pool)
