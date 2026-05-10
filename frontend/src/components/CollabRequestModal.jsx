import { useState, useEffect } from 'react';
import { X, Send, Loader2, CheckCircle2 } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';

const API = import.meta.env.VITE_API_URL;

export default function CollabRequestModal({ isOpen, onClose, projects, targetUserName, initialSelectedId }) {
  const { getToken } = useAuth();
  const [selectedProjectId, setSelectedProjectId] = useState(initialSelectedId);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    setSelectedProjectId(initialSelectedId);
  }, [initialSelectedId, isOpen]);

  if (!isOpen) return null;

  const handleRequest = async () => {
    if (!selectedProjectId) return;
    setLoading(true);
    try {
      const token = await getToken();
      await axios.post(`${API}/api/projects/${selectedProjectId}/request-collab`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSuccess(true);
      setTimeout(() => {
        setSuccess(false);
        onClose();
      }, 2000);
    } catch (err) {
      console.error('Request failed', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[500] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-300">
      <div className="bg-[#131826] border border-white/10 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden scale-in-center">
        {/* Header */}
        <div className="p-6 border-b border-white/5 flex items-center justify-between bg-[#0a0e17]/50">
          <div>
            <h3 className="text-xl font-bold text-white">Select Project</h3>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">Which project of {targetUserName} do you want to join?</p>
          </div>
          <button onClick={onClose} className="p-2 text-[var(--color-text-muted)] hover:text-white transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* List */}
        <div className="p-6 max-h-[400px] overflow-y-auto space-y-3">
          {projects.filter(p => p.status !== 'CLOSED' && !p.isMember).length > 0 ? (
            projects.filter(p => p.status !== 'CLOSED' && !p.isMember).map(proj => (
              <button
                key={proj._id}
                disabled={proj.hasRequested}
                onClick={() => setSelectedProjectId(proj._id)}
                className={`w-full p-4 rounded-2xl border transition-all text-left group ${
                  proj.hasRequested ? 'opacity-50 cursor-not-allowed border-white/5 bg-white/5' :
                  selectedProjectId === proj._id 
                    ? 'border-[var(--color-brand-cyan)] bg-[var(--color-brand-cyan)]/10' 
                    : 'border-white/5 bg-white/5 hover:border-white/20'
                }`}
              >
                <div className="flex justify-between items-start mb-1">
                  <h4 className={`font-bold ${selectedProjectId === proj._id ? 'text-[var(--color-brand-cyan)]' : 'text-white'}`}>
                    {proj.title}
                  </h4>
                  {proj.hasRequested ? (
                    <span className="text-[10px] font-black text-orange-500 uppercase tracking-widest">Requested</span>
                  ) : selectedProjectId === proj._id && (
                    <CheckCircle2 className="w-4 h-4 text-[var(--color-brand-cyan)]" />
                  )}
                </div>
                <p className="text-xs text-[var(--color-text-muted)] line-clamp-2">{proj.description}</p>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-[#0a0e17] text-[var(--color-brand-cyan)] border border-[var(--color-brand-cyan)]/20">
                    {proj.slots} slots open
                  </span>
                </div>
              </button>
            ))
          ) : (
            <div className="text-center py-10">
              <p className="text-sm text-[var(--color-text-muted)]">No active projects available for collaboration.</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/5 bg-[#0a0e17]/50 flex gap-3">
          <button
            onClick={onClose}
            className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold transition-colors text-sm"
          >
            Cancel
          </button>
          <button
            onClick={handleRequest}
            disabled={!selectedProjectId || loading || success}
            className={`flex-1 py-3 rounded-xl font-bold transition-all text-sm flex items-center justify-center gap-2 ${
              success 
                ? 'bg-green-500 text-white' 
                : 'bg-[var(--color-brand-cyan)] text-[#0a0e17] hover:bg-[var(--color-brand-cyan)]/90 disabled:opacity-50'
            }`}
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : success ? <CheckCircle2 className="w-4 h-4" /> : <Send className="w-4 h-4" />}
            {success ? 'Request Sent!' : 'Send Request'}
          </button>
        </div>
      </div>
    </div>
  );
}
