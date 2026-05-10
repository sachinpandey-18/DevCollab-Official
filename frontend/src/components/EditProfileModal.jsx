import { useState, useEffect } from 'react';
import { X, Save, GitBranch, Sparkles, Loader2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';

const API = import.meta.env.VITE_API_URL;

export default function EditProfileModal({ isOpen, onClose, initialData, onSave }) {
  const { getToken } = useAuth();
  const [formData, setFormData] = useState({
    name: '', bio: '', location: '', experience: '',
    skills: '', githubUsername: '', email: ''
  });
  const [aiBio, setAiBio]     = useState(false);
  const [bioDone, setBioDone] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name:           initialData.name || '',
        bio:            initialData.bio || '',
        location:       initialData.location || '',
        experience:     initialData.experience || '',
        skills:         initialData.skills ? initialData.skills.join(', ') : '',
        githubUsername: initialData.githubUsername || '',
        email:          initialData.email || ''
      });
    }
  }, [initialData]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = await getToken();
      const updatedData = {
        ...formData,
        skills: formData.skills.split(',').map(s => s.trim()).filter(Boolean),
        replaceSkills: true  // full replacement from profile modal
      };
      const res = await axios.put(`${import.meta.env.VITE_API_URL}/api/users/me`, updatedData, {
        headers: { Authorization: `Bearer ${token}` }
      });
      onSave(res.data); // use server response so githubUsername etc are included
      onClose();
    } catch (err) {
      console.error('Failed to update profile', err);
    }
  };


  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#131826] border border-[var(--color-brand-cyan)]/20 rounded-2xl w-full max-w-lg overflow-hidden shadow-[0_0_50px_rgba(0,229,255,0.1)]">
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#0a0e17]">
          <h2 className="text-xl font-heading font-bold text-white">Edit Profile</h2>
          <button onClick={onClose} className="p-2 text-[var(--color-text-muted)] hover:text-white rounded-lg hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Name</label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Email Address</label>
            <input
              type="email"
              required
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider">Bio</label>
            </div>
            <textarea
              required
              value={formData.bio}
              onChange={(e) => setFormData({ ...formData, bio: e.target.value })}
              className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
              rows={3}
              placeholder="Type keywords or a rough draft, then click ✨ AI Write Bio"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Location</label>
              <input
                type="text"
                value={formData.location}
                onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Experience</label>
              <input
                type="text"
                value={formData.experience}
                onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                placeholder="e.g. 4 years"
                className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Skills (comma separated)</label>
            <input
              type="text"
              value={formData.skills}
              onChange={(e) => setFormData({ ...formData, skills: e.target.value })}
              placeholder="React, Node.js, Python"
              className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
            />
          </div>

          {/* GitHub Username */}
          <div>
            <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" /> GitHub Username
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-[var(--color-text-muted)]">@</span>
              <input
                type="text"
                value={formData.githubUsername}
                onChange={e => setFormData({ ...formData, githubUsername: e.target.value.replace(/^@/, '').trim() })}
                placeholder="your-github-username"
                className="w-full bg-[#0a0e17] border border-white/10 rounded-xl pl-8 pr-4 py-3 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
              />
            </div>
            <p className="text-[10px] text-[var(--color-text-muted)] mt-1">Your GitHub profile will appear on your DevCollab profile page.</p>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              className="w-full bg-[var(--color-brand-cyan)] text-[#0a0e17] py-3 rounded-xl font-bold hover:bg-[var(--color-brand-cyan)]/90 transition-all flex items-center justify-center gap-2"
            >
              <Save className="w-5 h-5" /> Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
