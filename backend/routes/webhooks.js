const express = require('express');
const subscriptionModel = require('../models/subscription');
const userModel = require('../models/user');

const router = express.Router();

router.post('/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const stripeKey = process.env.STRIPE_SECRET_KEY;
  if (!stripeKey || stripeKey.includes('your_stripe')) {
    return res.json({ received: true, demo: true });
  }

  try {
    const stripe = require('stripe')(stripeKey);
    const sig = req.headers['stripe-signature'];
    let event;
    try {
      event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
    } catch (err) {
      return res.status(400).json({ error: `Webhook signature error: ${err.message}` });
    }

    if (event.type === 'customer.subscription.created' || event.type === 'customer.subscription.updated') {
      const sub = event.data.object;
      const customer = await stripe.customers.retrieve(sub.customer);
      const user = userModel.getByEmail(customer.email);
      if (user) {
        const isActive = sub.status === 'active';
        userModel.update(user.id, { role: isActive ? 'subscriber' : 'free', stripeCustomerId: sub.customer });
        subscriptionModel.upsertByUserId(user.id, {
          stripeSubscriptionId: sub.id,
          plan: isActive ? 'pro' : 'free',
          status: sub.status,
          currentPeriodEnd: new Date(sub.current_period_end * 1000).toISOString(),
        });
      }
    } else if (event.type === 'customer.subscription.deleted') {
      const sub = event.data.object;
      const existing = subscriptionModel.getByStripeId(sub.id);
      if (existing) {
        subscriptionModel.update(existing.id, { plan: 'free', status: 'canceled', currentPeriodEnd: null });
        userModel.update(existing.user_id, { role: 'free' });
      }
    }

    res.json({ received: true });
  } catch (err) {
    console.error('Webhook error:', err);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

module.exports = router;
