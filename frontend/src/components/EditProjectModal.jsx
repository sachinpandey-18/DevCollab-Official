import { useState, useEffect } from 'react';
import { X, GitBranch, Download, Loader2, CheckCircle2, AlertCircle } from 'lucide-react';
import { useAuth } from '@clerk/clerk-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

export default function EditProjectModal({ isOpen, onClose, project, onProjectUpdated }) {
  const { getToken } = useAuth();
  const [formData, setFormData] = useState({
    title: '', description: '', githubUrl: '', techStack: '',
    category: 'Web App', difficulty: 'Intermediate', slots: 2, status: 'OPEN'
  });
  const [loading, setLoading] = useState(false);
  const [ghImporting, setGhImporting] = useState(false);
  const [ghError, setGhError] = useState('');

  useEffect(() => {
    if (project) {
      setFormData({
        title: project.title || '',
        description: project.description || '',
        githubUrl: project.githubUrl || '',
        techStack: project.requiredSkills ? project.requiredSkills.join(', ') : '',
        category: project.category || 'Web App',
        difficulty: project.difficulty || 'Intermediate',
        slots: project.slots || 2,
        status: project.status || 'OPEN'
      });
    }
  }, [project]);

  if (!isOpen) return null;

  const importFromGitHub = async () => {
    if (!formData.githubUrl.includes('github.com')) {
      setGhError('Please enter a valid GitHub URL first.');
      return;
    }
    setGhImporting(true);
    setGhError('');
    try {
      const res = await axios.get(`${API}/api/github/repo?url=${encodeURIComponent(formData.githubUrl)}`);
      const { name, description, languages, topics } = res.data;
      const stackSet = new Set([...languages, ...topics.map(t => t.replace(/-/g, ' '))].map(s => s.charAt(0).toUpperCase() + s.slice(1)));
      const techStack = [...stackSet].slice(0, 6).join(', ');
      setFormData(prev => ({ ...prev, title: name.replace(/-/g, ' ').replace(/_/g, ' '), description: description || prev.description, techStack }));
    } catch {
      setGhError('Could not fetch repo.');
    } finally {
      setGhImporting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    console.log('Submitting project update to:', `${API}/api/projects/${project._id}`, formData);
    try {
      const token = await getToken();
      const res = await axios.put(`${API}/api/projects/${project._id}`, formData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (onProjectUpdated) onProjectUpdated(res.data);
      onClose();
    } catch (err) {
      console.error('Failed to update project:', err);
      alert('Failed to update project: ' + (err.response?.data?.error || err.message));
    } finally {
      setLoading(false);
    }
  };

  const inputCls = "w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)] transition-colors";
  const labelCls = "block text-sm font-medium mb-1.5 text-[var(--color-text-muted)]";

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-[#131826] border border-white/10 rounded-2xl w-full max-w-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-white/5 bg-[#0a0e17] shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="text-xl font-heading font-bold text-white">Edit Project</h2>
          </div>
          <button onClick={onClose} className="p-2 text-[var(--color-text-muted)] hover:text-white rounded-full hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          <div>
            <label className={labelCls}>GitHub URL</label>
            <div className="flex gap-2">
              <input type="url" className={inputCls + " flex-1"} value={formData.githubUrl} onChange={e => setFormData({ ...formData, githubUrl: e.target.value })} />
              <button type="button" onClick={importFromGitHub} disabled={ghImporting} className="px-4 py-2.5 rounded-xl bg-[#24292f] text-white text-sm disabled:opacity-50 flex items-center gap-2">
                {ghImporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                Import
              </button>
            </div>
            {ghError && <p className="text-red-400 text-xs mt-1">{ghError}</p>}
          </div>

          <div>
            <label className={labelCls}>Title</label>
            <input required type="text" className={inputCls} value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
          </div>

          <div>
            <label className={labelCls}>Description</label>
            <textarea required rows={3} className={inputCls + " resize-none"} value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Category</label>
              <select className={inputCls} value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}>
                <option>Web App</option><option>Mobile App</option><option>AI/ML</option><option>Open Source</option><option>Startup</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Status</label>
              <select className={inputCls} value={formData.status} onChange={e => setFormData({ ...formData, status: e.target.value })}>
                <option>OPEN</option><option>IN PROGRESS</option><option>CLOSED</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Tech Stack</label>
              <input type="text" className={inputCls} value={formData.techStack} onChange={e => setFormData({ ...formData, techStack: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>Open Slots</label>
              <input type="number" min="0" className={inputCls} value={formData.slots} onChange={e => setFormData({ ...formData, slots: parseInt(e.target.value) })} />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2 border-t border-white/5">
            <button type="button" onClick={onClose} className="px-5 py-2.5 rounded-xl text-sm hover:bg-white/5 transition-colors text-white">Cancel</button>
            <button type="submit" disabled={loading} className="px-5 py-2.5 rounded-xl bg-[var(--color-brand-cyan)] text-[#0a0e17] font-bold shadow-lg disabled:opacity-70 flex items-center gap-2">
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {loading ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
