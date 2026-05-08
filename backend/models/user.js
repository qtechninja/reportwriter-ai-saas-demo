let db;

function init(database) {
  db = database;
}

function getAll() {
  return db.prepare('SELECT id, email, role, stripe_customer_id, created_at FROM users ORDER BY created_at DESC').all();
}

function getById(id) {
  return db.prepare('SELECT id, email, role, stripe_customer_id, created_at FROM users WHERE id = ?').get(id);
}

function getByEmail(email) {
  return db.prepare('SELECT * FROM users WHERE email = ?').get(email);
}

function create({ email, passwordHash, role = 'free', stripeCustomerId = null }) {
  const result = db.prepare(
    'INSERT INTO users (email, password_hash, role, stripe_customer_id) VALUES (?, ?, ?, ?)'
  ).run(email, passwordHash, role, stripeCustomerId);
  return getById(result.lastInsertRowid);
}

function update(id, updates) {
  const fields = [];
  const values = [];
  if (updates.role !== undefined) { fields.push('role = ?'); values.push(updates.role); }
  if (updates.stripeCustomerId !== undefined) { fields.push('stripe_customer_id = ?'); values.push(updates.stripeCustomerId); }
  if (!fields.length) return getById(id);
  values.push(id);
  db.prepare(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return getById(id);
}

function remove(id) {
  db.prepare('DELETE FROM users WHERE id = ?').run(id);
}

module.exports = { init, getAll, getById, getByEmail, create, update, remove };
