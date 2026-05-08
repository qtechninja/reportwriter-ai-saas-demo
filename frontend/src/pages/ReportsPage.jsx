import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FileText, Plus, Search, Trash2, Edit2, Clock, ChevronRight } from 'lucide-react';
import { api } from '../lib/api';
import { Card } from '../components/ui/Card';
import Badge from '../components/ui/Badge';
import Button from '../components/ui/Button';
import Modal from '../components/ui/Modal';
import EmptyState from '../components/ui/EmptyState';
import { SkeletonCard, ErrorState } from '../components/ui/Loading';
import { useToast } from '../components/ui/Toast';

export default function ReportsPage() {
  const navigate = useNavigate();
  const { addToast } = useToast();
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  function load() {
    setLoading(true);
    api.get('/reports')
      .then(res => setReports(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, []);

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/reports/${deleteTarget.id}`);
      setReports(r => r.filter(x => x.id !== deleteTarget.id));
      addToast({ message: 'Report deleted', type: 'success' });
      setDeleteTarget(null);
    } catch (err) {
      addToast({ message: err.message, type: 'error' });
    } finally {
      setDeleting(false);
    }
  }

  function formatDate(d) {
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function wordCount(html) {
    return (html?.replace(/<[^>]+>/g, ' ') || '').trim().split(/\s+/).filter(w => w).length;
  }

  const filtered = reports.filter(r =>
    r.title.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="h-8 bg-gray-200 rounded w-32 animate-pulse" />
          <div className="h-10 bg-gray-200 rounded w-28 animate-pulse" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[...Array(4)].map((_, i) => <SkeletonCard key={i} />)}
        </div>
      </div>
    );
  }

  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900">My Reports</h1>
          <p className="text-gray-500 text-sm mt-0.5">{reports.length} report{reports.length !== 1 ? 's' : ''} total</p>
        </div>
        <Button onClick={() => navigate('/reports/new')} className="gap-2 sm:w-auto w-full justify-center">
          <Plus className="w-4 h-4" />
          New Report
        </Button>
      </div>

      {/* Search */}
      {reports.length > 0 && (
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search reports..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="input-field pl-9"
          />
        </div>
      )}

      {/* Empty state */}
      {reports.length === 0 && (
        <Card>
          <EmptyState
            icon={FileText}
            title="No reports yet"
            message="Create your first AI-powered report. Choose a topic and let the AI generate a professional, structured report in seconds."
            action={
              <Button onClick={() => navigate('/reports/new')} className="gap-2">
                <Plus className="w-4 h-4" />
                Create Your First Report
              </Button>
            }
          />
        </Card>
      )}

      {/* Search empty state */}
      {reports.length > 0 && filtered.length === 0 && (
        <Card>
          <EmptyState
            icon={Search}
            title="No results found"
            message={`No reports match "${search}". Try a different search term.`}
          />
        </Card>
      )}

      {/* Reports grid */}
      {filtered.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map(report => (
            <Card
              key={report.id}
              className="hover:shadow-md transition-shadow duration-200"
            >
              <div className="p-5">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="w-9 h-9 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                    <FileText className="w-4 h-4 text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2">{report.title}</h3>
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <span className="text-xs text-gray-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {formatDate(report.updated_at)}
                      </span>
                      <span className="text-gray-200">·</span>
                      <span className="text-xs text-gray-400">{wordCount(report.content).toLocaleString()} words</span>
                      {report.generated_at && <Badge variant="primary" className="text-xs">AI</Badge>}
                    </div>
                  </div>
                </div>

                {report.content && (
                  <p className="text-xs text-gray-500 line-clamp-2 mb-4 leading-relaxed">
                    {report.content.replace(/<[^>]+>/g, ' ').trim().slice(0, 120)}...
                  </p>
                )}

                <div className="flex items-center gap-2 pt-3 border-t border-gray-100">
                  <Link
                    to={`/reports/${report.id}`}
                    className="flex-1 btn-secondary text-xs flex items-center justify-center gap-1.5"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Edit
                  </Link>
                  <button
                    onClick={() => setDeleteTarget(report)}
                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-colors duration-150"
                    title="Delete report"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      <Modal
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete Report"
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600">
            Are you sure you want to delete <strong>"{deleteTarget?.title}"</strong>? This action cannot be undone.
          </p>
          <div className="flex gap-3 justify-end">
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" loading={deleting} onClick={handleDelete}>
              Delete Report
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
