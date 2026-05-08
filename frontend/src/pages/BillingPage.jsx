import { useState, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import { CreditCard, CheckCircle, Zap, Shield, BarChart2, FileText, ExternalLink, Star } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../components/ui/Toast';
import { Card, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { SkeletonCard, ErrorState } from '../components/ui/Loading';

const FREE_FEATURES = [
  'Up to 3 reports',
  'AI report generation',
  'Rich text editor',
  'Basic formatting tools',
];

const PRO_FEATURES = [
  'Up to 50 reports',
  'Priority AI generation',
  'All formatting tools',
  'Word count & spellcheck',
  'Export & share reports',
  'Priority support',
];

export default function BillingPage() {
  const { addToast } = useToast();
  const location = useLocation();
  const [subscription, setSubscription] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [portalLoading, setPortalLoading] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get('success') === 'true') {
      addToast({ message: 'Subscription activated! Welcome to Pro.', type: 'success' });
    } else if (params.get('canceled') === 'true') {
      addToast({ message: 'Checkout was canceled. No charge was made.', type: 'warning' });
    } else if (params.get('demo') === 'checkout') {
      addToast({ message: 'Demo mode: Stripe checkout would open here with a real API key.', type: 'warning', duration: 6000 });
    } else if (params.get('demo') === 'portal') {
      addToast({ message: 'Demo mode: Stripe billing portal would open here with a real API key.', type: 'warning', duration: 6000 });
    }
  }, []);

  useEffect(() => {
    Promise.all([
      api.get('/subscription/status'),
      api.get('/reports'),
    ])
      .then(([subRes, reportsRes]) => {
        setSubscription(subRes.data);
        setReports(reportsRes.data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  async function handleUpgrade() {
    setCheckoutLoading(true);
    try {
      const res = await api.post('/subscription/create-checkout', {});
      window.location.href = res.data.url;
    } catch (err) {
      addToast({ message: err.message, type: 'error' });
    } finally {
      setCheckoutLoading(false);
    }
  }

  async function handleBillingPortal() {
    setPortalLoading(true);
    try {
      const res = await api.post('/subscription/billing-portal', {});
      window.location.href = res.data.url;
    } catch (err) {
      addToast({ message: err.message, type: 'error' });
    } finally {
      setPortalLoading(false);
    }
  }

  function formatDate(d) {
    if (!d) return 'N/A';
    return new Date(d).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  }

  if (loading) {
    return (
      <div className="space-y-6 max-w-3xl">
        <div className="h-8 bg-gray-200 rounded w-40 animate-pulse" />
        <SkeletonCard />
        <div className="grid grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  const plan = subscription?.plan || 'free';
  const isPro = plan === 'pro' || plan === 'admin';
  const limit = { free: 3, pro: 50, admin: 999 }[plan] || 3;
  const usage = reports.length;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Billing & Subscription</h1>
        <p className="text-gray-500 text-sm mt-0.5">Manage your plan and billing information.</p>
      </div>

      {/* Current plan card */}
      <Card className={isPro ? 'border-primary-200 ring-1 ring-primary-100' : ''}>
        <CardBody>
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isPro ? 'bg-primary-100' : 'bg-gray-100'}`}>
              {isPro ? <Star className="w-6 h-6 text-primary-600" /> : <CreditCard className="w-6 h-6 text-gray-500" />}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <h2 className="text-lg font-bold text-gray-900">{subscription?.planLabel || 'Free'} Plan</h2>
                <Badge variant={isPro ? 'success' : 'primary'}>
                  {subscription?.status === 'active' ? 'Active' : subscription?.status || 'Active'}
                </Badge>
              </div>
              {isPro && subscription?.currentPeriodEnd && (
                <p className="text-sm text-gray-500 mb-1">
                  Renews on {formatDate(subscription.currentPeriodEnd)}
                </p>
              )}
              {!isPro && (
                <p className="text-sm text-gray-500 mb-1">
                  Up to 3 reports · Basic AI generation
                </p>
              )}

              {/* Usage bar */}
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs text-gray-500 mb-1.5">
                  <span>Reports used</span>
                  <span className="font-medium">{usage} / {limit === 999 ? '∞' : limit}</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-1.5">
                  <div
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      usage / limit >= 0.9 ? 'bg-red-500' : usage / limit >= 0.7 ? 'bg-amber-500' : 'bg-primary-600'
                    }`}
                    style={{ width: `${Math.min((usage / (limit === 999 ? 1 : limit)) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {isPro ? (
                <Button
                  variant="secondary"
                  loading={portalLoading}
                  onClick={handleBillingPortal}
                  className="gap-2 whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4" />
                  Manage Billing
                </Button>
              ) : (
                <Button
                  loading={checkoutLoading}
                  onClick={handleUpgrade}
                  className="gap-2 whitespace-nowrap"
                >
                  <Zap className="w-4 h-4" />
                  Upgrade to Pro
                </Button>
              )}
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Plan comparison */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {/* Free plan */}
        <Card className={!isPro ? 'ring-2 ring-gray-300' : ''}>
          <CardBody>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-bold text-gray-900">Free</h3>
              {!isPro && <Badge variant="primary">Current</Badge>}
            </div>
            <div className="mb-4">
              <span className="text-3xl font-bold text-gray-900">$0</span>
              <span className="text-gray-500 text-sm">/month</span>
            </div>
            <ul className="space-y-2.5 mb-6">
              {FREE_FEATURES.map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            {isPro ? (
              <p className="text-xs text-gray-400 text-center">Downgrade by canceling Pro</p>
            ) : (
              <button disabled className="w-full btn-secondary opacity-60 cursor-default">Current Plan</button>
            )}
          </CardBody>
        </Card>

        {/* Pro plan */}
        <Card className={`${isPro ? 'ring-2 ring-primary-400 border-primary-200' : ''} relative overflow-hidden`}>
          {!isPro && (
            <div className="absolute top-3 right-3">
              <Badge variant="warning" className="text-xs">Recommended</Badge>
            </div>
          )}
          <CardBody>
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-base font-bold text-gray-900">Pro</h3>
              {isPro && <Badge variant="success">Active</Badge>}
            </div>
            <div className="mb-4">
              <span className="text-3xl font-bold text-gray-900">$29</span>
              <span className="text-gray-500 text-sm">/month</span>
            </div>
            <ul className="space-y-2.5 mb-6">
              {PRO_FEATURES.map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-gray-600">
                  <CheckCircle className="w-4 h-4 text-primary-500 flex-shrink-0" />
                  {f}
                </li>
              ))}
            </ul>
            {isPro ? (
              <button
                onClick={handleBillingPortal}
                disabled={portalLoading}
                className="w-full btn-secondary"
              >
                Manage Subscription
              </button>
            ) : (
              <Button
                onClick={handleUpgrade}
                loading={checkoutLoading}
                className="w-full gap-2"
              >
                <Zap className="w-4 h-4" />
                Upgrade Now
              </Button>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Feature highlights */}
      <Card>
        <CardBody>
          <h3 className="text-base font-semibold text-gray-900 mb-4">Why upgrade to Pro?</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: FileText, title: '50 Reports', desc: '16x more reports than the free plan for heavy users.' },
              { icon: Zap, title: 'Priority AI', desc: 'Faster AI generation with access to premium models.' },
              { icon: Shield, title: 'Priority Support', desc: 'Get help fast with dedicated email support.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="text-center p-4 rounded-xl bg-gray-50">
                <div className="w-10 h-10 bg-primary-100 rounded-xl flex items-center justify-center mx-auto mb-3">
                  <Icon className="w-5 h-5 text-primary-600" />
                </div>
                <p className="text-sm font-semibold text-gray-900 mb-1">{title}</p>
                <p className="text-xs text-gray-500 leading-relaxed">{desc}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>

      {/* FAQ */}
      <Card>
        <CardBody>
          <h3 className="text-base font-semibold text-gray-900 mb-4">Frequently Asked Questions</h3>
          <div className="space-y-4">
            {[
              { q: 'Can I cancel anytime?', a: "Yes, you can cancel your Pro subscription at any time. You'll keep access until the end of your billing period." },
              { q: 'What payment methods do you accept?', a: 'We accept all major credit and debit cards (Visa, Mastercard, Amex) via Stripe.' },
              { q: 'Do my reports stay if I downgrade?', a: "Yes. Existing reports are never deleted. You just won't be able to create new ones past the free limit." },
            ].map(({ q, a }) => (
              <div key={q}>
                <p className="text-sm font-medium text-gray-900 mb-1">{q}</p>
                <p className="text-sm text-gray-500 leading-relaxed">{a}</p>
              </div>
            ))}
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
