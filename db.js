import { Pool } from 'pg'


const pool = new Pool({
    user: process.env.PGUSER,
    host: process.env.PGHOST,
    database:process.env.PGDATABASE,
    port: process.env.PGPORT
})

export default pool