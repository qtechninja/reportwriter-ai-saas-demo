const express = require('express');
const userModel = require('../models/user');
const subscriptionModel = require('../models/subscription');
const reportModel = require('../models/report');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

router.get('/me', authenticate, (req, res) => {
  try {
    const user = userModel.getById(req.user.id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const subscription = subscriptionModel.getByUserId(req.user.id);
    const reportCount = reportModel.countByUserId(req.user.id);
    res.json({ data: { ...user, subscription, reportCount } });
  } catch (err) {
    console.error('Get me error:', err);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

module.exports = router;
