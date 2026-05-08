const express = require('express');
const { authenticate } = require('../middleware/auth');
const subscriptionModel = require('../models/subscription');
const userModel = require('../models/user');

const router = express.Router();

const PLAN_LIMITS = { free: 3, pro: 50, admin: 999 };
const PLAN_LABELS = { free: 'Free', pro: 'Pro', admin: 'Admin' };

router.get('/status', authenticate, (req, res) => {
  try {
    const subscription = subscriptionModel.getByUserId(req.user.id);
    const plan = subscription?.plan || 'free';
    res.json({
      data: {
        plan,
        planLabel: PLAN_LABELS[plan] || 'Free',
        status: subscription?.status || 'active',
        currentPeriodEnd: subscription?.current_period_end || null,
        reportLimit: PLAN_LIMITS[plan] || 3,
        stripeSubscriptionId: subscription?.stripe_subscription_id || null,
      },
    });
  } catch (err) {
    console.error('Subscription status error:', err);
    res.status(500).json({ error: 'Failed to fetch subscription' });
  }
});

router.post('/create-checkout', authenticate, async (req, res) => {
  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey || stripeKey.includes('your_stripe')) {
      return res.json({
        data: {
          url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/billing?demo=checkout`,
          demo: true,
        },
      });
    }
    const stripe = require('stripe')(stripeKey);
    const user = userModel.getById(req.user.id);
    let customerId = user.stripe_customer_id;
    if (!customerId) {
      const customer = await stripe.customers.create({ email: user.email });
      customerId = customer.id;
      userModel.update(req.user.id, { stripeCustomerId: customerId });
    }
    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [{ price: process.env.STRIPE_PRICE_ID_PRO, quantity: 1 }],
      success_url: `${process.env.FRONTEND_URL}/billing?success=true`,
      cancel_url: `${process.env.FRONTEND_URL}/billing?canceled=true`,
    });
    res.json({ data: { url: session.url } });
  } catch (err) {
    console.error('Create checkout error:', err);
    res.status(500).json({ error: 'Failed to create checkout session' });
  }
});

router.post('/billing-portal', authenticate, async (req, res) => {
  try {
    const stripeKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeKey || stripeKey.includes('your_stripe')) {
      return res.json({
        data: {
          url: `${process.env.FRONTEND_URL || 'http://localhost:5173'}/billing?demo=portal`,
          demo: true,
        },
      });
    }
    const stripe = require('stripe')(stripeKey);
    const user = userModel.getById(req.user.id);
    if (!user.stripe_customer_id) {
      return res.status(400).json({ error: 'No billing account found' });
    }
    const session = await stripe.billingPortal.sessions.create({
      customer: user.stripe_customer_id,
      return_url: `${process.env.FRONTEND_URL}/billing`,
    });
    res.json({ data: { url: session.url } });
  } catch (err) {
    console.error('Billing portal error:', err);
    res.status(500).json({ error: 'Failed to create billing portal session' });
  }
});

module.exports = router;
