let db;

function init(database) {
  db = database;
}

function getAll(userId) {
  return db.prepare('SELECT * FROM reports WHERE user_id = ? ORDER BY updated_at DESC').all(userId);
}

function getById(id, userId) {
  if (userId !== undefined) {
    return db.prepare('SELECT * FROM reports WHERE id = ? AND user_id = ?').get(id, userId);
  }
  return db.prepare('SELECT * FROM reports WHERE id = ?').get(id);
}

function create({ userId, title, content = '', generatedAt = null }) {
  const result = db.prepare(
    'INSERT INTO reports (user_id, title, content, generated_at) VALUES (?, ?, ?, ?)'
  ).run(userId, title, content, generatedAt);
  return getById(result.lastInsertRowid);
}

function update(id, userId, { title, content }) {
  db.prepare("UPDATE reports SET title = ?, content = ?, updated_at = datetime('now') WHERE id = ? AND user_id = ?")
    .run(title, content, id, userId);
  return getById(id, userId);
}

function remove(id, userId) {
  db.prepare('DELETE FROM reports WHERE id = ? AND user_id = ?').run(id, userId);
}

function countByUserId(userId) {
  return db.prepare('SELECT COUNT(*) as count FROM reports WHERE user_id = ?').get(userId).count;
}

module.exports = { init, getAll, getById, create, update, remove, countByUserId };
