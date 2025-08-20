import pkg from 'pg';
const { Pool } = pkg;

const pool = new Pool({
  connectionString: "postgresql://sultan_db_user:smAUKbOcMD8nVxeHGGExKa9rNg98xWub@dpg-d2hvj97diees73cmme6g-a.oregon-postgres.render.com/sultan_db",
  ssl: {
    rejectUnauthorized: false
  }
});

async function test() {
  try {
    // إدخال قيمة جديدة للتجربة
    await pool.query("INSERT INTO scores (name, score) VALUES ($1, $2)", ["Ali", 200]);

    // قراءة البيانات من الجدول
    const result = await pool.query('SELECT * FROM scores;');
    console.log(result.rows);
  } catch (err) {
    console.error('DB Error:', err);
  } finally {
    await pool.end();
  }
}

test();
