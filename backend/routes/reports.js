const express = require('express');
const { authenticate } = require('../middleware/auth');
const reportModel = require('../models/report');
const subscriptionModel = require('../models/subscription');

const router = express.Router();

const PLAN_LIMITS = { free: 3, pro: 50, admin: 999 };

router.get('/', authenticate, (req, res) => {
  try {
    const reports = reportModel.getAll(req.user.id);
    res.json({ data: reports });
  } catch (err) {
    console.error('List reports error:', err);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

router.post('/generate', authenticate, async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || !prompt.trim()) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    const baseUrl = process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1';
    const model = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';

    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Transfer-Encoding', 'chunked');
    res.setHeader('Cache-Control', 'no-cache');

    if (!apiKey || apiKey.includes('your-openai')) {
      const paragraphs = generateMockReport(prompt).split(/(?<=<\/p>|<\/h[12]>)/);
      let i = 0;
      const interval = setInterval(() => {
        if (i < paragraphs.length) {
          if (paragraphs[i].trim()) res.write(paragraphs[i]);
          i++;
        } else {
          clearInterval(interval);
          res.end();
        }
      }, 180);
      return;
    }

    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: 'You are an expert business report writer. Generate a professional, well-structured report in HTML format using <h1>, <h2>, <p>, <strong>, <em> tags only. Include executive summary, key findings, and recommendations sections.' },
          { role: 'user', content: `Write a business report about: ${prompt}` },
        ],
        stream: true,
        max_tokens: 1500,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const chunk = decoder.decode(value, { stream: true });
      for (const line of chunk.split('\n').filter(l => l.startsWith('data: '))) {
        const data = line.slice(6);
        if (data === '[DONE]') continue;
        try {
          const content = JSON.parse(data).choices?.[0]?.delta?.content;
          if (content) res.write(content);
        } catch { /* skip malformed chunks */ }
      }
    }
    res.end();
  } catch (err) {
    console.error('Generate report error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to generate report' });
    } else {
      res.end();
    }
  }
});

router.get('/:id', authenticate, (req, res) => {
  try {
    const report = reportModel.getById(req.params.id, req.user.id);
    if (!report) return res.status(404).json({ error: 'Report not found' });
    res.json({ data: report });
  } catch (err) {
    console.error('Get report error:', err);
    res.status(500).json({ error: 'Failed to fetch report' });
  }
});

router.post('/', authenticate, (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    const subscription = subscriptionModel.getByUserId(req.user.id);
    const plan = subscription?.plan || 'free';
    const limit = PLAN_LIMITS[plan] || 3;
    if (reportModel.countByUserId(req.user.id) >= limit) {
      return res.status(403).json({
        error: `Report limit reached (${limit} for ${plan} plan). Upgrade to Pro for up to 50 reports.`,
        limitReached: true,
      });
    }
    const report = reportModel.create({ userId: req.user.id, title: title.trim(), content: content || '' });
    res.status(201).json({ data: report });
  } catch (err) {
    console.error('Create report error:', err);
    res.status(500).json({ error: 'Failed to create report' });
  }
});

router.put('/:id', authenticate, (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || !title.trim()) {
      return res.status(400).json({ error: 'Title is required' });
    }
    if (!reportModel.getById(req.params.id, req.user.id)) {
      return res.status(404).json({ error: 'Report not found' });
    }
    const report = reportModel.update(req.params.id, req.user.id, { title: title.trim(), content: content || '' });
    res.json({ data: report });
  } catch (err) {
    console.error('Update report error:', err);
    res.status(500).json({ error: 'Failed to update report' });
  }
});

router.delete('/:id', authenticate, (req, res) => {
  try {
    if (!reportModel.getById(req.params.id, req.user.id)) {
      return res.status(404).json({ error: 'Report not found' });
    }
    reportModel.remove(req.params.id, req.user.id);
    res.json({ data: { success: true } });
  } catch (err) {
    console.error('Delete report error:', err);
    res.status(500).json({ error: 'Failed to delete report' });
  }
});

function generateMockReport(prompt) {
  const title = prompt.length > 60 ? prompt.slice(0, 60) + '...' : prompt;
  return `<h1>${title}</h1>
<h2>Executive Summary</h2>
<p>This report provides a comprehensive analysis of <strong>${prompt.slice(0, 40)}</strong>. Our findings indicate significant opportunities for strategic improvement and growth across key operational dimensions.</p>
<h2>Key Findings</h2>
<p><strong>Performance Metrics</strong>: Current performance indicators show a <em>15% improvement</em> over the previous period, driven primarily by operational efficiencies and improved market positioning strategies.</p>
<p><strong>Market Opportunity</strong>: The total addressable market represents a substantial growth opportunity valued at approximately <strong>$2.4 billion</strong>, with our current market share positioned at 3.2% and trending upward.</p>
<p><strong>Competitive Landscape</strong>: Analysis of the competitive environment reveals three primary competitors. Our differentiated approach provides a sustainable competitive advantage in quality, reliability, and customer satisfaction scores.</p>
<h2>Detailed Analysis</h2>
<p>Data gathered from multiple sources indicates a clear trend toward increased adoption of innovative solutions in this domain. Customer feedback consistently highlights the importance of reliability, performance, and cost-effectiveness as primary decision criteria when evaluating vendors.</p>
<p>Our operational review identified several key areas where targeted investments would yield measurable returns within a 6–12 month timeframe. Implementation of the recommended changes is projected to result in a <strong>23% efficiency improvement</strong> and corresponding cost reductions of approximately $340K annually.</p>
<h2>Recommendations</h2>
<p><strong>1. Immediate Priorities (0–90 days)</strong>: Focus resources on the highest-impact opportunities identified in this report. Establish clear ownership, success metrics, and accountability for each initiative.</p>
<p><strong>2. Medium-term Strategy (3–12 months)</strong>: Develop a phased implementation roadmap that balances quick wins with longer-term structural improvements. Allocate appropriate budget and headcount to support execution.</p>
<p><strong>3. Long-term Vision (12+ months)</strong>: Position the organization for sustained competitive advantage through continued investment in innovation, talent development, and customer success programs.</p>
<h2>Conclusion</h2>
<p>This analysis demonstrates the significant opportunity available through disciplined execution of the recommended strategies. With proper resource allocation and organizational alignment, the projected outcomes represent a compelling return on investment and a clear path to achieving our strategic objectives over the next 18 months.</p>`;
}

module.exports = router;
