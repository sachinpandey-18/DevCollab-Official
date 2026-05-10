import { useState } from 'react';
import { X, GitBranch, Download, Star, GitFork, Loader2, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export default function PostProjectModal({ isOpen, onClose, onProjectPosted }) {
  const { getToken } = useAuth();
  const [formData, setFormData] = useState({
    title: '', description: '', githubUrl: '', techStack: '',
    category: 'Web App', difficulty: 'Intermediate', slots: 2
  });
  const [loading, setLoading]         = useState(false);
  const [ghImporting, setGhImporting] = useState(false);
  const [ghPreview, setGhPreview]     = useState(null);
  const [ghError, setGhError]         = useState('');
  const [aiEnhancing, setAiEnhancing] = useState(false);
  const [aiSuccess, setAiSuccess]     = useState(false);

  if (!isOpen) return null;

  // ── Import from GitHub repo URL ──
  const importFromGitHub = async () => {
    if (!formData.githubUrl.includes('github.com')) {
      setGhError('Please enter a valid GitHub URL first.');
      return;
    }
    setGhImporting(true);
    setGhError('');
    setGhPreview(null);
    try {
      const res = await axios.get(`${API}/api/github/repo?url=${encodeURIComponent(formData.githubUrl)}`);
      const { name, description, stars, forks, languages, topics } = res.data;

      // Build tech stack from languages + topics
      const stackSet = new Set([...languages, ...topics.map(t => t.replace(/-/g, ' '))].map(s => s.charAt(0).toUpperCase() + s.slice(1)));
      const techStack = [...stackSet].slice(0, 6).join(', ');

      setFormData(prev => ({
        ...prev,
        title: name.replace(/-/g, ' ').replace(/_/g, ' '),
        description: description || prev.description,
        techStack
      }));
      setGhPreview({ name, stars, forks, languages });
    } catch {
      setGhError('Could not fetch repo. Make sure the URL is public and correct.');
    } finally {
      setGhImporting(false);
    }
  };



  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const token = await getToken();
      await axios.post(`${API}/api/projects`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (onProjectPosted) onProjectPosted();
      // Reset form
      setFormData({ title: '', description: '', githubUrl: '', techStack: '', category: 'Web App', difficulty: 'Intermediate', slots: 2 });
      setGhPreview(null);
      onClose();
    } catch (err) {
      console.error('Failed to post project:', err);
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)] transition-colors";
  const labelCls = "block text-sm font-medium mb-1.5 text-[var(--color-text-muted)]";

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#131826] border border-white/10 rounded-2xl w-full max-w-2xl overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.5)] max-h-[90vh] flex flex-col">

        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-[#0a0e17] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[var(--color-brand-cyan)]/10 border border-[var(--color-brand-cyan)]/20 flex items-center justify-center">
              <GitBranch className="w-5 h-5 text-[var(--color-brand-cyan)]" />
            </div>
            <h2 className="text-xl font-heading font-bold">Post a New Project</h2>
          </div>
          <button onClick={onClose} className="p-2 text-[var(--color-text-muted)] hover:text-white rounded-full hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">

          {/* GitHub URL + Import button */}
          <div>
            <label className={labelCls + " flex items-center gap-1.5"}>
              <GitBranch className="w-4 h-4" /> GitHub Repository URL
            </label>
            <div className="flex gap-2">
              <input
                required
                type="url"
                placeholder="https://github.com/username/repo"
                className={inputCls + " flex-1"}
                value={formData.githubUrl}
                onChange={e => { setFormData({ ...formData, githubUrl: e.target.value }); setGhPreview(null); setGhError(''); }}
              />
              <button
                type="button"
                onClick={importFromGitHub}
                disabled={ghImporting || !formData.githubUrl}
                className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#24292f] hover:bg-[#30373e] border border-white/10 text-white text-sm font-medium transition-colors disabled:opacity-50 whitespace-nowrap"
              >
                {ghImporting
                  ? <Loader2 className="w-4 h-4 animate-spin" />
                  : <Download className="w-4 h-4" />
                }
                Import
              </button>
            </div>

            {/* GitHub preview card */}
            {ghPreview && (
              <div className="mt-3 p-3 bg-[#0a0e17] border border-[var(--color-brand-cyan)]/20 rounded-xl flex items-center gap-3 animate-in fade-in">
                <CheckCircle2 className="w-5 h-5 text-[var(--color-brand-cyan)] shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-bold text-white truncate">{ghPreview.name}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    {ghPreview.languages?.join(', ')} · ⭐ {ghPreview.stars} · 🍴 {ghPreview.forks}
                  </p>
                </div>
                <span className="text-xs text-[var(--color-brand-cyan)] font-medium shrink-0">Auto-filled ✓</span>
              </div>
            )}
            {ghError && (
              <div className="mt-2 flex items-center gap-2 text-red-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />{ghError}
              </div>
            )}
          </div>

          {/* Title */}
          <div>
            <label className={labelCls}>Project Title</label>
            <input
              required
              type="text"
              placeholder="e.g. Next.js SaaS Boilerplate"
              className={inputCls}
              value={formData.title}
              onChange={e => setFormData({ ...formData, title: e.target.value })}
            />
          </div>

          {/* Description */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className={labelCls + " mb-0"}>Description</label>
            </div>
            <textarea
              required
              rows={3}
              placeholder="What are you building and who are you looking for?"
              className={inputCls + " resize-none"}
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
            />
          </div>

          {/* Category + Difficulty */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls + " appearance-none"} value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                <option>Web App</option><option>Mobile App</option><option>AI/ML</option>
                <option>Open Source</option><option>Startup</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Difficulty</label>
              <select className={inputCls + " appearance-none"} value={formData.difficulty} onChange={e => setFormData({ ...formData, difficulty: e.target.value })}>
                <option>Beginner</option><option>Intermediate</option><option>Advanced</option>
              </select>
            </div>
          </div>

          {/* Tech Stack + Slots */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Tech Stack <span className="text-[var(--color-brand-cyan)]">(comma separated)</span></label>
              <input
                type="text"
                placeholder="React, Node.js, Tailwind"
                className={inputCls}
                value={formData.techStack}
                onChange={e => setFormData({ ...formData, techStack: e.target.value })}
              />
            </div>
            <div>
              <label className={labelCls}>Open Slots</label>
              <input
                type="number" min="1" max="10"
                className={inputCls}
                value={formData.slots}
                onChange={e => setFormData({ ...formData, slots: parseInt(e.target.value) })}
              />
            </div>
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2 border-t border-white/5">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-white/5 transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 rounded-xl text-sm font-medium bg-[var(--color-brand-cyan)] text-[#0a0e17] hover:bg-[var(--color-brand-cyan)]/90 transition-colors shadow-[0_0_15px_rgba(0,229,255,0.2)] flex items-center gap-2 disabled:opacity-70"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Publishing...' : 'Publish Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
