import express from 'express'
import pool from './db.js'



const app = express();
//setup app to handle request + router
app.use(express.json())
app.listen(3000);

app.get('/patients', async (req, res) => {  
const result = await pool.query('select * from patient');
    res.status(200).json(result.rows)
})

app.post('/patients', async (req, res) => {
    try {
        // console.log(req.body);
        const name = req.body?.name;
        if (typeof name !== 'string') {
            return res.status(400).json({ message: 'name must be a string' })
        }
        if (name.trim().length < 2) {
            return res.status(400).json({ message: 'Patient name must contain at least 2 characters' })
        }
        if (/\d/.test(name)) {
            return res.status(400).json({ message: 'name must not contain numbers' })
        }

        if (name.trim().length > 100) {
            return res.status(400).json({ message: 'name must not exceed 100 characters' })
        }

        const result = await pool.query('insert into patient(name) values($1)', [name.trim()]);
        res.status(201).json({ message: 'patient created successfully' })
    
    }catch (error) {
        console.error(error)
        return res.status(500).json({message:'Internal server error'})
    }
})

app.put('/patients/:id', async (req, res) => {
    const id = req.params.id
    const newName = req.body?.name
    if (!Number.isInteger(Number(id)) || (Number(id)<=0)) {
        return res.status(400).json({message:'Invalid id'})
    }
    if (typeof newName !== "string") {
        return res.status(400).json({message:'Invalid name'})
    }
    if (newName.trim().length < 2 ) {
        return res.status(400).json({message:'Name must have at least 2 characters'})
    }
    const result = await pool.query('update patient set name=$1 where patient_id=$2', [newName, id]);
    if (result.rowCount == 0) {
        return res.status(404).json({message:'Patient not found!'})
    }
     if (result.rowCount == 1) {
        return res.status(200).json({message:'Patient updated successfully!'})
    }
})

app.delete('/patients/:id', async (req, res) => {
    try {
        const id = req.params.id
        if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
            return res.status(400).json({ message: "Invalid ID" });
        }
        const result = await pool.query('delete from patient where patient_id = $1', [id])
        if (result.rowCount == 0) {
            return res.status(404).json({ message: 'Patient not found!' })
        }
        if (result.rowCount == 1) {
            return res.status(200).json({ message: 'Patient deleted successfully!' })
        }
    } catch(error) {
        console.error(error.code)
        console.error(error.message)
        if (error.code === "23503") {
            return res.status(409).json({message: "Cannot delete patient with existing visits"})
        }
        return res.status(500).json({message: "Internal server error"})
    }
})
