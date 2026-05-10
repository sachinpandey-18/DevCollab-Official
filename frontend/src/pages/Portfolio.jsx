import { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import axios from 'axios';
import { MapPin, Briefcase, ExternalLink, Mail, Award, Code2, Sparkles, FolderGit2, Loader2, Globe, MessageSquare, Star, Zap, CheckCircle2, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import CollabRequestModal from '../components/CollabRequestModal';

export default function Portfolio() {
  const { clerkId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isCollabModalOpen, setIsCollabModalOpen] = useState(false);
  const [preSelectedProjectId, setPreSelectedProjectId] = useState(null);
  const navigate = useNavigate();
  const { userId: currentUserId, getToken, isSignedIn } = useAuth();

  useEffect(() => {
    const fetchPortfolio = async () => {
      try {
        const token = isSignedIn ? await getToken() : null;
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/users/portfolio/${clerkId}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        setData(res.data);
      } catch (err) {
        setError('Portfolio not found or private.');
      } finally {
        setLoading(false);
      }
    };
    fetchPortfolio();
  }, [clerkId, getToken, isSignedIn]);

  if (loading) return (
    <div className="min-h-screen bg-[#0a0e17] flex items-center justify-center">
      <Loader2 className="w-12 h-12 text-[var(--color-brand-cyan)] animate-spin" />
    </div>
  );

  if (error || !data) return (
    <div className="min-h-screen bg-[#0a0e17] flex items-center justify-center flex-col gap-4">
      <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center text-red-500">
        <Globe className="w-10 h-10" />
      </div>
      <h2 className="text-2xl font-bold text-white">{error || 'Portfolio not found'}</h2>
    </div>
  );

  const { user, projects } = data;

  return (
    <div className="min-h-screen bg-[#0a0e17] text-white selection:bg-[var(--color-brand-cyan)]/30">
      {/* Background Decor */}
      <div className="fixed top-0 left-0 w-full h-full overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[var(--color-brand-cyan)]/10 blur-[150px] rounded-full" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[var(--color-brand-purple)]/10 blur-[150px] rounded-full" />
      </div>

      <div className="max-w-5xl mx-auto px-6 py-20">
        {/* Profile Header */}
        <div className="flex flex-col md:flex-row items-center gap-10 mb-20 animate-in fade-in slide-in-from-bottom-8 duration-700">
          <div className="relative group">
            <div className="absolute -inset-1 bg-gradient-to-r from-[var(--color-brand-cyan)] to-[var(--color-brand-purple)] rounded-full blur opacity-40 group-hover:opacity-75 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative w-40 h-40 rounded-full border-4 border-[#0a0e17] overflow-hidden">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#131826] flex items-center justify-center text-4xl font-bold text-white">
                  {user.name?.substring(0, 2).toUpperCase()}
                </div>
              )}
            </div>
          </div>

          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
              <h1 className="text-5xl font-black tracking-tight">{user.name}</h1>
              <span className="px-3 py-1 rounded-full bg-[var(--color-brand-cyan)]/10 text-[var(--color-brand-cyan)] text-xs font-black uppercase tracking-widest border border-[var(--color-brand-cyan)]/20">Verified Pro</span>
            </div>
            <p className="text-xl text-[var(--color-brand-cyan)] font-medium mb-6">{user.role || 'Full Stack Developer'}</p>
            
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-6 text-[var(--color-text-muted)] text-sm mb-8">
              <span className="flex items-center gap-2"><MapPin className="w-4 h-4 text-[var(--color-brand-cyan)]" /> {user.location || 'Remote'}</span>
              <span className="flex items-center gap-2"><Briefcase className="w-4 h-4 text-[var(--color-brand-cyan)]" /> {user.experience || 'Experienced'}</span>
              <span className="flex items-center gap-2"><Mail className="w-4 h-4 text-[var(--color-brand-cyan)]" /> {user.email}</span>
            </div>

              <button 
                onClick={() => {
                  if (!isSignedIn) {
                    navigate('/sign-in');
                    return;
                  }
                  
                  const joinableProjects = projects.filter(p => p.status !== 'CLOSED' && !p.isMember);
                  if (joinableProjects.length === 0) {
                    // Already a member of everything joinable, go to chat
                    const firstGroup = projects.find(p => p.isMember && p.groupId);
                    if (firstGroup) {
                      navigate('/messages', { state: { targetGroupId: firstGroup.groupId } });
                    } else {
                      navigate('/messages', { state: { targetUserId: user.clerkId } });
                    }
                    return;
                  }

                  setPreSelectedProjectId(null);
                  setIsCollabModalOpen(true);
                }}
                className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[var(--color-brand-cyan)] text-[#0a0e17] font-bold transition-all shadow-lg"
              >
                {isSignedIn ? "Let's Collab" : "Sign in to Collab"}
              </button>
            </div>
          </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20 animate-in fade-in slide-in-from-bottom-12 duration-1000">
          <div className="bg-[#131826]/40 backdrop-blur-md border border-white/5 p-6 rounded-3xl text-center">
            <p className="text-3xl font-black text-white mb-1">{projects.length}</p>
            <p className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-widest">Active Projects</p>
          </div>
          <div className="bg-[#131826]/40 backdrop-blur-md border border-white/5 p-6 rounded-3xl text-center">
            <p className="text-3xl font-black text-[var(--color-brand-cyan)] mb-1">{user.skills?.length || 0}</p>
            <p className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-widest">Tech Skills</p>
          </div>
          <div className="bg-[#131826]/40 backdrop-blur-md border border-white/5 p-6 rounded-3xl text-center">
            <p className="text-3xl font-black text-white mb-1">5.0</p>
            <p className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-widest">Rating</p>
          </div>
          <div className="bg-[#131826]/40 backdrop-blur-md border border-white/5 p-6 rounded-3xl text-center">
            <p className="text-3xl font-black text-[var(--color-brand-purple)] mb-1">12</p>
            <p className="text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-widest">Collabs</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
          {/* Left Column: Bio & Skills */}
          <div className="lg:col-span-1 space-y-12">
            <section>
              <div className="flex items-center gap-3 mb-6">
                <Sparkles className="w-5 h-5 text-[var(--color-brand-cyan)]" />
                <h2 className="text-xl font-bold uppercase tracking-widest">About</h2>
              </div>
              <p className="text-[var(--color-text-muted)] leading-relaxed bg-[#131826]/30 p-6 rounded-3xl border border-white/5 italic">
                "{user.bio || 'This developer is too focused on coding to write a bio yet. Rest assured, they are awesome.'}"
              </p>
            </section>

            <section>
              <div className="flex items-center gap-3 mb-6">
                <Code2 className="w-5 h-5 text-[var(--color-brand-purple)]" />
                <h2 className="text-xl font-bold uppercase tracking-widest">Tech Stack</h2>
              </div>
              <div className="flex flex-wrap gap-2">
                {user.skills?.map(skill => (
                  <span key={skill} className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-sm font-medium hover:border-[var(--color-brand-cyan)]/50 transition-colors">
                    {skill}
                  </span>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column: Projects */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-3 mb-8">
              <FolderGit2 className="w-6 h-6 text-[var(--color-brand-cyan)]" />
              <h2 className="text-2xl font-black tracking-tight">Active Collaborations</h2>
            </div>

            <div className="grid grid-cols-1 gap-6">
              {projects.length > 0 ? (
                projects.map(proj => (
                  <div key={proj._id} className="group bg-[#131826]/40 backdrop-blur-md border border-white/5 rounded-3xl p-8 hover:border-[var(--color-brand-cyan)]/30 transition-all hover:bg-[#1a2135]">
                    <div className="flex justify-between items-start mb-4">
                      <div className="w-14 h-14 rounded-2xl bg-[var(--color-brand-cyan)]/10 flex items-center justify-center text-2xl font-black text-[var(--color-brand-cyan)] border border-[var(--color-brand-cyan)]/20">
                        {proj.title.substring(0, 2).toUpperCase()}
                      </div>
                        {proj.isMember && (
                          <span className="px-2 py-1 rounded bg-green-500/10 text-green-500 text-[10px] font-bold uppercase tracking-wider">Joined</span>
                        )}
                        <button 
                          onClick={() => {
                            if (!isSignedIn) { navigate('/sign-in'); return; }
                            if (proj.isMember && proj.groupId) {
                              navigate('/messages', { state: { targetGroupId: proj.groupId } });
                            } else if (proj.hasRequested) {
                              navigate('/messages', { state: { targetUserId: user.clerkId } });
                            } else if (proj.slots > 0) {
                              setPreSelectedProjectId(proj._id);
                              setIsCollabModalOpen(true);
                            } else {
                              navigate('/messages', { state: { targetUserId: user.clerkId } });
                            }
                          }}
                          className="p-3 rounded-xl bg-white/5 hover:bg-white/10 text-[var(--color-text-muted)] hover:text-white transition-colors"
                        >
                          <MessageSquare className="w-5 h-5" />
                        </button>
                      </div>
                    <h3 className="text-2xl font-bold mb-2 group-hover:text-[var(--color-brand-cyan)] transition-colors">{proj.title}</h3>
                    <p className="text-[var(--color-text-muted)] leading-relaxed mb-6">{proj.description}</p>
                    <div className="flex flex-wrap gap-2">
                      {proj.requiredSkills?.map(s => (
                        <span key={s} className="px-3 py-1 rounded-lg bg-[#0a0e17] border border-white/5 text-[10px] font-bold uppercase tracking-wider">
                          {s}
                        </span>
                      ))}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-20 bg-white/5 rounded-3xl border border-dashed border-white/10">
                  <p className="text-[var(--color-text-muted)]">No active projects to showcase yet.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <CollabRequestModal 
        isOpen={isCollabModalOpen}
        onClose={() => setIsCollabModalOpen(false)}
        projects={projects}
        targetUserName={user.name}
        initialSelectedId={preSelectedProjectId}
      />
    </div>
  );
}
