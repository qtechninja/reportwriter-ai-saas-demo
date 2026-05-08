let db;

function init(database) {
  db = database;
}

function getByUserId(userId) {
  return db.prepare('SELECT * FROM subscriptions WHERE user_id = ? ORDER BY created_at DESC LIMIT 1').get(userId);
}

function getByStripeId(stripeSubscriptionId) {
  return db.prepare('SELECT * FROM subscriptions WHERE stripe_subscription_id = ?').get(stripeSubscriptionId);
}

function create({ userId, stripeSubscriptionId, plan, status, currentPeriodEnd }) {
  const result = db.prepare(
    'INSERT INTO subscriptions (user_id, stripe_subscription_id, plan, status, current_period_end) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, stripeSubscriptionId, plan, status, currentPeriodEnd);
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(result.lastInsertRowid);
}

function update(id, { plan, status, currentPeriodEnd }) {
  db.prepare('UPDATE subscriptions SET plan = ?, status = ?, current_period_end = ? WHERE id = ?')
    .run(plan, status, currentPeriodEnd, id);
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(id);
}

function upsertByUserId(userId, data) {
  const existing = getByUserId(userId);
  if (existing) return update(existing.id, data);
  return create({ userId, ...data });
}

module.exports = { init, getByUserId, getByStripeId, create, update, upsertByUserId };
