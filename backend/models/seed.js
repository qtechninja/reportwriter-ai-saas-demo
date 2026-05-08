const bcrypt = require('bcryptjs');

function seedDatabase(db) {
  const { count } = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (count > 0) return;

  const adminHash = bcrypt.hashSync('admin123', 10);
  const userHash = bcrypt.hashSync('password123', 10);

  const insertUser = db.prepare(
    'INSERT INTO users (email, password_hash, role, stripe_customer_id, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const insertSub = db.prepare(
    'INSERT INTO subscriptions (user_id, stripe_subscription_id, plan, status, current_period_end, created_at) VALUES (?, ?, ?, ?, ?, ?)'
  );
  const insertReport = db.prepare(
    'INSERT INTO reports (user_id, title, content, generated_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)'
  );

  const adminId = insertUser.run('admin@reportwriter.ai', adminHash, 'admin', 'cus_admin001', '2024-01-01 08:00:00').lastInsertRowid;
  const proId = insertUser.run('sarah@example.com', userHash, 'subscriber', 'cus_sarah001', '2024-01-15 09:00:00').lastInsertRowid;
  const freeId = insertUser.run('john@example.com', userHash, 'free', null, '2024-02-01 10:00:00').lastInsertRowid;
  insertUser.run('demo@example.com', userHash, 'free', null, '2024-02-10 11:00:00');

  insertSub.run(adminId, 'sub_admin001', 'pro', 'active', '2025-12-31 00:00:00', '2024-01-01 08:00:00');
  insertSub.run(proId, 'sub_sarah001', 'pro', 'active', '2025-06-15 00:00:00', '2024-01-15 09:00:00');
  insertSub.run(freeId, null, 'free', 'active', null, '2024-02-01 10:00:00');

  const r1 = `<h1>Q4 Financial Performance Analysis</h1>
<p>This report provides a comprehensive overview of our Q4 financial results, highlighting key metrics and performance indicators across all business units.</p>
<h2>Revenue Overview</h2>
<p>Total revenue for Q4 reached <strong>$4.2 million</strong>, representing a <strong>23% year-over-year growth</strong>. The SaaS division contributed 67% of total revenue, while professional services accounted for the remaining 33%.</p>
<h2>Key Performance Indicators</h2>
<p>Monthly Recurring Revenue (MRR) grew from $280K to <strong>$350K</strong> during the quarter. Customer churn remained low at <em>2.1%</em>, significantly below the industry average of 5.3%.</p>
<h2>Operating Expenses</h2>
<p>Operating expenses increased by 15% QoQ, primarily driven by expanded engineering headcount and increased cloud infrastructure costs to support growing user base.</p>
<h2>Outlook</h2>
<p>Based on current pipeline strength and market conditions, we project Q1 revenue in the range of <strong>$4.5–4.8 million</strong>, representing continued momentum into the new fiscal year.</p>`;

  const r2 = `<h1>Market Expansion Strategy Report</h1>
<p>Following successful operations in North America, this report outlines our strategic approach to entering European and Asia-Pacific markets in 2025.</p>
<h2>Target Markets</h2>
<p>Primary focus markets include <strong>United Kingdom</strong>, <strong>Germany</strong>, and <strong>Singapore</strong>, selected based on market size, regulatory environment, and competitive landscape analysis.</p>
<h2>Go-to-Market Approach</h2>
<p>We recommend a <em>partnership-first</em> strategy, leveraging established local technology distributors to reduce time-to-market and minimize regulatory risks.</p>
<h2>Investment Requirements</h2>
<p>Estimated initial investment of <strong>$2.8 million</strong> over 18 months, including product localization, local sales teams, and regulatory compliance across target jurisdictions.</p>
<h2>Risk Assessment</h2>
<p>Key risks include currency fluctuation, GDPR compliance complexity in the EU, and longer enterprise sales cycles in the German market. Mitigation strategies have been identified for each risk factor.</p>`;

  const r3 = `<h1>Employee Satisfaction Survey Results</h1>
<p>Annual employee satisfaction survey conducted in February 2024 with an <strong>87% response rate</strong> from our 145 employees across all departments.</p>
<h2>Overall Satisfaction Score</h2>
<p>The company achieved an <strong>eNPS score of +42</strong>, placing us in the top quartile for companies of our size. This represents a 12-point improvement from last year.</p>
<h2>Top Strengths</h2>
<p>Employees consistently rated <em>work-life balance</em>, <em>career growth opportunities</em>, and <em>team collaboration</em> as our strongest areas. Remote work flexibility received the highest individual score at 4.7/5.0.</p>
<h2>Areas for Improvement</h2>
<p>Compensation benchmarking and cross-departmental communication were identified as primary areas requiring attention in the upcoming fiscal year.</p>`;

  const r4 = `<h1>Product Roadmap 2024 Mid-Year Review</h1>
<p>Mid-year review of our product development initiatives against the objectives established in January 2024.</p>
<h2>Completed Milestones</h2>
<p><strong>8 out of 12 planned features</strong> have been successfully delivered, including the AI-powered analytics dashboard, multi-tenant architecture upgrade, and mobile application v2.0.</p>
<h2>In Progress</h2>
<p>The API marketplace integration and advanced reporting suite are currently <em>75% complete</em> and on track for Q3 delivery.</p>
<h2>Delayed Items</h2>
<p>Two features—real-time collaboration tools and the customer success portal—have been pushed to Q4 due to technical complexity and resource constraints identified during sprint planning.</p>`;

  const r5 = `<h1>Sales Pipeline Analysis — March 2024</h1>
<p>Comprehensive review of the current sales pipeline with focus on deal velocity, win rates, and revenue forecasting for Q2 2024.</p>
<h2>Pipeline Summary</h2>
<p>Current pipeline value stands at <strong>$1.8 million</strong> across 47 active opportunities. Average deal size has increased to <strong>$38,200</strong>, up from $31,500 in the previous quarter.</p>
<h2>Stage Distribution</h2>
<p>Opportunities are distributed: 35% in Prospecting, 28% in Discovery, 22% in Proposal, and <em>15% in Negotiation</em>. The negotiation stage conversion rate has improved to 68%.</p>
<h2>Forecast</h2>
<p>Conservative Q2 forecast projects <strong>$890K in closed revenue</strong>, with an optimistic scenario reaching $1.2M if three enterprise deals close before quarter-end.</p>`;

  const r6 = `<h1>Technology Infrastructure Security Audit</h1>
<p>Annual security and performance audit of cloud infrastructure across all production environments conducted by an independent third party.</p>
<h2>Security Assessment</h2>
<p>Overall security posture rated <strong>Good</strong> with a score of <em>82/100</em>. Critical vulnerabilities: 0. High severity: 2 (remediated during audit). Medium severity: 7 (remediation in progress).</p>
<h2>Performance Metrics</h2>
<p>Application uptime averaged <strong>99.94%</strong> over the past 12 months. Average API response time improved to 127ms from 215ms following the Q1 infrastructure upgrade.</p>
<h2>Cost Optimization</h2>
<p>Identified <strong>$47K in annual savings</strong> through right-sizing of underutilized compute instances and migration of cold data to cheaper storage tiers.</p>`;

  const r7 = `<h1>Weekly Team Status Report — March 11–15</h1>
<p>Summary of team activities, completed work, and upcoming priorities for the week ending March 15, 2024.</p>
<h2>Completed This Week</h2>
<p>The development team delivered the <strong>user onboarding flow redesign</strong>, reducing time-to-first-value by 40%. QA completed regression testing for the upcoming v3.2 release.</p>
<h2>In Progress</h2>
<p>Frontend team is 60% through the new dashboard redesign. Backend team is finalizing the database migration scripts for the multi-region deployment.</p>
<h2>Blockers</h2>
<p>Awaiting design approval for the mobile navigation patterns. Legal review of updated Terms of Service expected by end of week.</p>`;

  insertReport.run(adminId, 'Q4 Financial Performance Analysis', r1, '2024-03-15 10:30:00', '2024-03-15 10:30:00', '2024-03-15 11:00:00');
  insertReport.run(adminId, 'Market Expansion Strategy Report', r2, '2024-03-10 14:20:00', '2024-03-10 14:20:00', '2024-03-10 15:00:00');
  insertReport.run(adminId, 'Employee Satisfaction Survey Results', r3, '2024-02-28 09:15:00', '2024-02-28 09:15:00', '2024-02-28 10:00:00');
  insertReport.run(adminId, 'Product Roadmap 2024 Mid-Year Review', r4, '2024-06-15 16:00:00', '2024-06-15 16:00:00', '2024-06-15 16:30:00');
  insertReport.run(proId, 'Sales Pipeline Analysis — March 2024', r5, '2024-03-20 11:00:00', '2024-03-20 11:00:00', '2024-03-20 11:45:00');
  insertReport.run(proId, 'Technology Infrastructure Security Audit', r6, '2024-02-20 15:00:00', '2024-02-20 15:00:00', '2024-02-20 15:30:00');
  insertReport.run(freeId, 'Weekly Team Status Report — March 11–15', r7, null, '2024-03-15 17:00:00', '2024-03-15 17:15:00');

  console.log('Database seeded with demo data');
  console.log('Demo accounts: admin@reportwriter.ai/admin123 | sarah@example.com/password123 | john@example.com/password123');
}

module.exports = { seedDatabase };
