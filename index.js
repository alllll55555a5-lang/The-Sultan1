import express from "express";
import pkg from "pg";
import cors from "cors";

const { Pool } = pkg;
const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// الاتصال بقاعدة البيانات (ضع رابطك هون)
const pool = new Pool({
  connectionString: "postgresql://sultan_db_user:smAUKbOcMD8nVxeHGGExKa9rNg98xWub@dpg-d2hvj97diees73cmme6g-a.oregon-postgres.render.com/sultan_db",
  ssl: { rejectUnauthorized: false },
});

// مثال: جلب كل اللاعبين
app.get("/players", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM players");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// مثال: إضافة لاعب جديد
app.post("/players", async (req, res) => {
  const { name, balance } = req.body;
  try {
    const result = await pool.query(
      "INSERT INTO players (name, balance) VALUES ($1, $2) RETURNING *",
      [name, balance]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(port, () => {
  console.log(`🚀 Server running on http://localhost:${port}`);
});
