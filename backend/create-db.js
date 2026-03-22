const mysql = require('mysql2');
const conn = mysql.createConnection({
  host: 'localhost',
  port: 3306,
  user: 'root',
  password: 'zqc@4788#$'
});
conn.query('CREATE DATABASE IF NOT EXISTS marketing_system', (err) => {
  console.log(err ? 'Error:' + err : 'Database created');
  conn.end();
});
