import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Plus, TrendingUp, CreditCard, BarChart2, Clock, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { Card, CardBody } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import { SkeletonCard, ErrorState } from '../components/ui/Loading';
import EmptyState from '../components/ui/EmptyState';

const PLAN_LIMITS = { free: 3, pro: 50, admin: 999 };

function StatCard({ icon: Icon, label, value, sub, color = 'primary' }) {
  const colors = {
    primary: 'bg-primary-50 text-primary-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    amber: 'bg-amber-50 text-amber-600',
    violet: 'bg-violet-50 text-violet-600',
  };
  return (
    <Card>
      <CardBody>
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm text-gray-500 mb-1">{label}</p>
            <p className="text-2xl font-bold text-gray-900">{value}</p>
            {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
          </div>
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${colors[color]}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
      </CardBody>
    </Card>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [reports, setReports] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    Promise.all([
      api.get('/reports'),
      api.get('/subscription/status'),
    ])
      .then(([reportsRes, subRes]) => {
        setReports(reportsRes.data);
        setSubscription(subRes.data);
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const plan = subscription?.plan || 'free';
  const limit = PLAN_LIMITS[plan] || 3;
  const usage = reports.length;
  const usagePct = Math.min((usage / limit) * 100, 100);

  function formatDate(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function wordCount(html) {
    const text = html?.replace(/<[^>]+>/g, ' ') || '';
    return text.trim().split(/\s+/).filter(w => w).length;
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
        <SkeletonCard />
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  const recentReports = reports.slice(0, 5);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Welcome back{user?.email ? `, ${user.email.split('@')[0]}` : ''}!
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Here's an overview of your reporting activity.</p>
        </div>
        <Button onClick={() => navigate('/reports/new')} className="hidden sm:inline-flex gap-2">
          <Plus className="w-4 h-4" />
          New Report
        </Button>
      </div>

      {/* Stats grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={FileText}
          label="Total Reports"
          value={usage}
          sub={`of ${limit === 999 ? 'unlimited' : limit} allowed`}
          color="primary"
        />
        <StatCard
          icon={CreditCard}
          label="Current Plan"
          value={subscription?.planLabel || 'Free'}
          sub={plan === 'pro' && subscription?.currentPeriodEnd ? `Renews ${formatDate(subscription.currentPeriodEnd)}` : 'Upgrade for more'}
          color="emerald"
        />
        <StatCard
          icon={BarChart2}
          label="Usage"
          value={`${Math.round(usagePct)}%`}
          sub={`${usage} / ${limit === 999 ? '∞' : limit} reports`}
          color="amber"
        />
        <StatCard
          icon={TrendingUp}
          label="Remaining"
          value={limit === 999 ? '∞' : Math.max(0, limit - usage)}
          sub="reports available"
          color="violet"
        />
      </div>

      {/* Usage progress */}
      {limit !== 999 && (
        <Card>
          <CardBody>
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">Report Usage</span>
              <span className="text-sm text-gray-500">{usage}/{limit}</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className={`h-2 rounded-full transition-all duration-500 ${
                  usagePct >= 90 ? 'bg-red-500' : usagePct >= 70 ? 'bg-amber-500' : 'bg-primary-600'
                }`}
                style={{ width: `${usagePct}%` }}
              />
            </div>
            {plan === 'free' && usage >= limit && (
              <p className="text-xs text-red-600 mt-2">
                You've reached the free plan limit.{' '}
                <Link to="/billing" className="underline font-medium">Upgrade to Pro</Link> for up to 50 reports.
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {/* Recent reports */}
      <Card>
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <h2 className="text-base font-semibold text-gray-900">Recent Reports</h2>
          <Link to="/reports" className="text-sm text-primary-600 hover:text-primary-700 font-medium flex items-center gap-1">
            View all <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        {recentReports.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No reports yet"
            message="Create your first report to get started."
            action={
              <Button onClick={() => navigate('/reports/new')} className="gap-2">
                <Plus className="w-4 h-4" />
                Create Report
              </Button>
            }
          />
        ) : (
          <div className="divide-y divide-gray-50">
            {recentReports.map(report => (
              <Link
                key={report.id}
                to={`/reports/${report.id}`}
                className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50 transition-colors duration-150 group"
              >
                <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                  <FileText className="w-4 h-4 text-primary-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate group-hover:text-primary-700 transition-colors">
                    {report.title}
                  </p>
                  <p className="text-xs text-gray-400 mt-0.5 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {formatDate(report.updated_at)}
                    <span className="text-gray-300 mx-1">·</span>
                    {wordCount(report.content)} words
                  </p>
                </div>
                {report.generated_at && (
                  <Badge variant="primary">AI Generated</Badge>
                )}
                <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary-500 transition-colors" />
              </Link>
            ))}
          </div>
        )}
      </Card>

      {/* Upgrade CTA for free users */}
      {plan === 'free' && (
        <Card className="border-primary-200 bg-gradient-to-r from-primary-50 to-violet-50">
          <CardBody className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <div className="flex-1">
              <h3 className="text-base font-semibold text-gray-900">Unlock Pro Features</h3>
              <p className="text-sm text-gray-600 mt-0.5">
                Get up to 50 reports, priority AI generation, and advanced formatting tools.
              </p>
            </div>
            <Link to="/billing">
              <Button className="whitespace-nowrap">Upgrade to Pro</Button>
            </Link>
          </CardBody>
        </Card>
      )}

      {/* Mobile create button */}
      <div className="sm:hidden">
        <Button onClick={() => navigate('/reports/new')} className="w-full gap-2">
          <Plus className="w-4 h-4" />
          New Report
        </Button>
      </div>
    </div>
  );
}
