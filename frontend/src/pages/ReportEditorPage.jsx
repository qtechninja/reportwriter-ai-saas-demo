import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Save, Bold, Italic, Heading1, Heading2, AlignLeft,
  Sparkles, CheckCircle, AlertCircle
} from 'lucide-react';
import { api, API_BASE } from '../lib/api';
import { useToast } from '../components/ui/Toast';
import Button from '../components/ui/Button';
import { Textarea } from '../components/ui/Input';
import { PageLoader, ErrorState } from '../components/ui/Loading';

export default function ReportEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const editorRef = useRef(null);
  const isNew = !id;

  const [title, setTitle] = useState('');
  const [wordCount, setWordCount] = useState(0);
  const [isDirty, setIsDirty] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [saveStatus, setSaveStatus] = useState(null); // 'saved' | 'error' | null

  // AI panel state
  const [prompt, setPrompt] = useState('');
  const [generating, setGenerating] = useState(false);
  const [generatingStatus, setGeneratingStatus] = useState('');

  // Load existing report
  useEffect(() => {
    if (isNew) {
      setLoading(false);
      return;
    }
    api.get(`/reports/${id}`)
      .then(res => {
        setTitle(res.data.title);
        if (editorRef.current) {
          editorRef.current.innerHTML = res.data.content || '';
          updateWordCount();
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  // Set editor initial HTML after loading
  useEffect(() => {
    if (!loading && isNew && editorRef.current && editorRef.current.innerHTML === '') {
      editorRef.current.innerHTML = '<p></p>';
    }
  }, [loading, isNew]);

  const updateWordCount = useCallback(() => {
    const text = editorRef.current?.textContent || '';
    setWordCount(text.trim().split(/\s+/).filter(w => w.length > 0).length);
  }, []);

  function handleEditorInput() {
    updateWordCount();
    setIsDirty(true);
    setSaveStatus(null);
  }

  function execFormat(command, value = null) {
    editorRef.current?.focus();
    document.execCommand(command, false, value);
    setIsDirty(true);
  }

  async function handleSave() {
    if (!title.trim()) {
      addToast({ message: 'Please add a title before saving', type: 'warning' });
      return;
    }
    const content = editorRef.current?.innerHTML || '';
    setSaving(true);
    setSaveStatus(null);
    try {
      if (isNew) {
        const res = await api.post('/reports', { title: title.trim(), content });
        addToast({ message: 'Report created!', type: 'success' });
        navigate(`/reports/${res.data.id}`, { replace: true });
      } else {
        await api.put(`/reports/${id}`, { title: title.trim(), content });
        setSaveStatus('saved');
        setIsDirty(false);
        addToast({ message: 'Report saved', type: 'success' });
      }
    } catch (err) {
      setSaveStatus('error');
      addToast({ message: err.message, type: 'error' });
    } finally {
      setSaving(false);
    }
  }

  async function handleGenerate() {
    if (!prompt.trim()) {
      addToast({ message: 'Please enter a prompt for the AI', type: 'warning' });
      return;
    }
    setGenerating(true);
    setGeneratingStatus('Generating your report...');

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${API_BASE}/reports/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: 'Generation failed' }));
        throw new Error(err.error || 'Generation failed');
      }

      if (editorRef.current) {
        editorRef.current.innerHTML = '';
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const chunk = decoder.decode(value, { stream: true });
        accumulated += chunk;
        if (editorRef.current) {
          editorRef.current.innerHTML = accumulated;
          editorRef.current.scrollTop = editorRef.current.scrollHeight;
        }
      }

      updateWordCount();
      setIsDirty(true);
      setSaveStatus(null);

      // Auto-fill title if empty
      if (!title.trim()) {
        const firstH1 = editorRef.current?.querySelector('h1');
        if (firstH1) setTitle(firstH1.textContent.trim());
        else setTitle(prompt.slice(0, 60));
      }

      setGeneratingStatus('');
      addToast({ message: 'Report generated! Review and save when ready.', type: 'success' });
    } catch (err) {
      setGeneratingStatus('');
      addToast({ message: err.message, type: 'error' });
    } finally {
      setGenerating(false);
    }
  }

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={() => window.location.reload()} />;

  const toolbarBtn = (onClick, title, children) => (
    <button
      onClick={onClick}
      title={title}
      type="button"
      className="p-1.5 rounded text-gray-600 hover:text-gray-900 hover:bg-gray-200 transition-colors duration-150 flex items-center justify-center"
    >
      {children}
    </button>
  );

  return (
    <div className="space-y-4">
      {/* Top bar */}
      <div className="flex items-center gap-4">
        <Link
          to="/reports"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Back to Reports</span>
        </Link>
        <div className="flex-1 min-w-0" />
        <div className="flex items-center gap-3">
          {saveStatus === 'saved' && (
            <span className="text-xs text-emerald-600 flex items-center gap-1">
              <CheckCircle className="w-3.5 h-3.5" /> Saved
            </span>
          )}
          {saveStatus === 'error' && (
            <span className="text-xs text-red-500 flex items-center gap-1">
              <AlertCircle className="w-3.5 h-3.5" /> Save failed
            </span>
          )}
          {isDirty && !saveStatus && (
            <span className="text-xs text-gray-400">Unsaved changes</span>
          )}
          <Button loading={saving} onClick={handleSave} className="gap-2">
            <Save className="w-4 h-4" />
            {isNew ? 'Create Report' : 'Save'}
          </Button>
        </div>
      </div>

      {/* Main editor layout */}
      <div className="flex flex-col lg:flex-row gap-6">
        {/* Editor panel */}
        <div className="flex-1 min-w-0">
          {/* Title */}
          <input
            type="text"
            placeholder="Report title..."
            value={title}
            onChange={e => { setTitle(e.target.value); setIsDirty(true); }}
            className="w-full text-2xl font-bold text-gray-900 placeholder-gray-300 border-0 focus:ring-0 focus:outline-none bg-transparent mb-4 py-2"
          />

          {/* Toolbar */}
          <div className="flex items-center gap-1 px-3 py-2 bg-gray-50 border border-gray-200 rounded-t-lg border-b-0">
            {toolbarBtn(() => execFormat('bold'), 'Bold', <Bold className="w-4 h-4" />)}
            {toolbarBtn(() => execFormat('italic'), 'Italic', <Italic className="w-4 h-4" />)}
            <div className="w-px h-5 bg-gray-300 mx-1" />
            {toolbarBtn(() => execFormat('formatBlock', 'h1'), 'Heading 1', <Heading1 className="w-4 h-4" />)}
            {toolbarBtn(() => execFormat('formatBlock', 'h2'), 'Heading 2', <Heading2 className="w-4 h-4" />)}
            {toolbarBtn(() => execFormat('formatBlock', 'p'), 'Paragraph', <AlignLeft className="w-4 h-4" />)}
          </div>

          {/* Contenteditable editor */}
          <div
            ref={editorRef}
            contentEditable
            spellCheck
            suppressContentEditableWarning
            onInput={handleEditorInput}
            className="
              min-h-[480px] p-5 border border-gray-200 rounded-b-lg bg-white
              focus:outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-300
              text-gray-800 leading-relaxed
              [&_h1]:text-2xl [&_h1]:font-bold [&_h1]:text-gray-900 [&_h1]:mb-3 [&_h1]:mt-4 [&_h1:first-child]:mt-0
              [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-gray-800 [&_h2]:mb-2 [&_h2]:mt-4
              [&_p]:text-gray-700 [&_p]:mb-3 [&_p]:leading-relaxed
              [&_strong]:font-bold [&_em]:italic
            "
          />

          {/* Footer */}
          <div className="flex items-center justify-between mt-2 px-1">
            <span className="text-xs text-gray-400">{wordCount.toLocaleString()} words</span>
            <span className="text-xs text-gray-400">Use the toolbar for formatting · Ctrl+B for bold · Ctrl+I for italic</span>
          </div>
        </div>

        {/* AI Generation Panel */}
        <div className="lg:w-72 flex-shrink-0">
          <div className="bg-white border border-gray-200 rounded-xl p-5 lg:sticky lg:top-24">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-7 h-7 rounded-lg bg-primary-100 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-primary-600" />
              </div>
              <h3 className="text-sm font-semibold text-gray-900">Generate with AI</h3>
            </div>

            <p className="text-xs text-gray-500 mb-3 leading-relaxed">
              Describe the report you need and AI will generate a structured, professional report for you.
            </p>

            <Textarea
              placeholder="e.g. Q3 sales performance analysis for our SaaS product, including revenue trends and churn analysis..."
              value={prompt}
              onChange={e => setPrompt(e.target.value)}
              rows={5}
              textareaClassName="text-sm"
              className="mb-3"
            />

            <Button
              onClick={handleGenerate}
              loading={generating}
              className="w-full gap-2"
              disabled={generating}
            >
              {generating ? 'Generating...' : <><Sparkles className="w-4 h-4" /> Generate Report</>}
            </Button>

            {generating && generatingStatus && (
              <p className="text-xs text-primary-600 mt-2 text-center">{generatingStatus}</p>
            )}

            <div className="mt-4 pt-4 border-t border-gray-100 space-y-2">
              <p className="text-xs font-medium text-gray-600">Example prompts</p>
              {[
                'Annual employee performance review summary',
                'Market analysis for product launch in APAC',
                'Monthly financial variance analysis',
              ].map(ex => (
                <button
                  key={ex}
                  onClick={() => setPrompt(ex)}
                  className="w-full text-left text-xs text-gray-500 hover:text-primary-600 hover:bg-primary-50 px-2 py-1.5 rounded transition-colors"
                >
                  "{ex}"
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
