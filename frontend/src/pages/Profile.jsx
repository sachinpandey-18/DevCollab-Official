import { useState, useEffect } from 'react';
import { MapPin, Briefcase, FolderGit2, Star, Edit3, Loader2, GitBranch, GitFork, Eye, ExternalLink, Users, BookMarked, Sparkles, FileText, Copy, Check, Trash2, Lock, CheckCircle2, AlertCircle, Globe } from 'lucide-react';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import clsx from 'clsx';
import EditProfileModal from '../components/EditProfileModal';
import PostProjectModal from '../components/PostProjectModal';
import EditProjectModal from '../components/EditProjectModal';

const API = import.meta.env.VITE_API_URL;

// ── Language color map ──────────────────────────────────────────
const LANG_COLORS = {
  JavaScript:'#f1e05a', TypeScript:'#3178c6', Python:'#3572A5', Java:'#b07219',
  Rust:'#dea584', Go:'#00ADD8', 'C++':'#f34b7d', Ruby:'#701516', PHP:'#4F5D95',
  Swift:'#F05138', Kotlin:'#A97BFF', Dart:'#00B4AB', HTML:'#e34c26', CSS:'#563d7c',
  Shell:'#89e051', Vue:'#41b883', default:'#8b949e'
};
const langColor = (l) => LANG_COLORS[l] || LANG_COLORS.default;

// ── GitHub Stats Card ───────────────────────────────────────────
function GitHubStatsCard({ username }) {
  const [ghUser, setGhUser]   = useState(null);
  const [repos, setRepos]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState('');

  useEffect(() => {
    if (!username) { setLoading(false); return; }
    setLoading(true); setError('');
    Promise.all([
      axios.get(`${API}/api/github/user/${username}`),
      axios.get(`${API}/api/github/user/${username}/repos`)
    ]).then(([u, r]) => {
      setGhUser(u.data);
      setRepos(r.data.filter(repo => !repo.fork).slice(0, 6));
    }).catch(() => setError('Could not load GitHub data.'))
      .finally(() => setLoading(false));
  }, [username]);

  if (!username) return null;
  if (loading) return (
    <div className="bg-[#131826] border border-white/5 rounded-2xl p-6 flex items-center justify-center">
      <Loader2 className="w-6 h-6 animate-spin text-[var(--color-brand-cyan)]" />
    </div>
  );
  if (error) return (
    <div className="bg-[#131826] border border-white/5 rounded-2xl p-6 text-center text-sm text-[var(--color-text-muted)]">
      {error}
    </div>
  );
  if (!ghUser) return null;

  return (
    <div className="bg-[#131826] border border-white/5 rounded-2xl p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-[#24292f] flex items-center justify-center">
            <GitBranch className="w-4 h-4 text-white" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{ghUser.login}</h3>
            <p className="text-xs text-[var(--color-text-muted)]">{ghUser.bio || 'GitHub Developer'}</p>
          </div>
        </div>
        <a
          href={ghUser.html_url}
          target="_blank"
          rel="noreferrer"
          className="text-xs text-[var(--color-brand-cyan)] hover:underline flex items-center gap-1"
        >
          View <ExternalLink className="w-3 h-3" />
        </a>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-3 text-center">
        {[
          { label: 'Repos', value: ghUser.public_repos, icon: <BookMarked className="w-3.5 h-3.5" /> },
          { label: 'Followers', value: ghUser.followers, icon: <Users className="w-3.5 h-3.5" /> },
          { label: 'Following', value: ghUser.following, icon: <Users className="w-3.5 h-3.5" /> },
        ].map(s => (
          <div key={s.label} className="bg-[#0a0e17] rounded-xl p-3 border border-white/5">
            <p className="text-lg font-bold text-white">{s.value?.toLocaleString()}</p>
            <p className="text-[10px] text-[var(--color-text-muted)] flex items-center justify-center gap-1 mt-0.5">{s.icon}{s.label}</p>
          </div>
        ))}
      </div>

      {/* Contribution graph embed via github-readme-stats */}
      <div className="rounded-xl overflow-hidden border border-white/5">
        <img
          src={`https://github-readme-stats.vercel.app/api?username=${username}&show_icons=true&theme=transparent&bg_color=0a0e17&title_color=00e5ff&text_color=aebac1&icon_color=00e5ff&border_color=ffffff10&hide_border=false&count_private=true`}
          alt="GitHub Stats"
          className="w-full"
          onError={e => { e.target.style.display = 'none'; }}
        />
      </div>

      {/* Top Repos */}
      <div>
        <h4 className="text-xs font-bold text-[var(--color-text-muted)] tracking-widest uppercase mb-3">Top Repositories</h4>
        <div className="space-y-2">
          {repos.map(repo => (
            <a
              key={repo.id}
              href={repo.html_url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-between p-3 bg-[#0a0e17] rounded-xl border border-white/5 hover:border-[var(--color-brand-cyan)]/30 hover:bg-[#131826] transition-all group"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-white truncate group-hover:text-[var(--color-brand-cyan)] transition-colors">{repo.name}</p>
                {repo.description && (
                  <p className="text-xs text-[var(--color-text-muted)] truncate mt-0.5">{repo.description}</p>
                )}
                <div className="flex items-center gap-3 mt-1.5">
                  {repo.language && (
                    <span className="flex items-center gap-1 text-[10px] text-[var(--color-text-muted)]">
                      <span className="w-2 h-2 rounded-full" style={{ background: langColor(repo.language) }} />
                      {repo.language}
                    </span>
                  )}
                  <span className="flex items-center gap-1 text-[10px] text-[var(--color-text-muted)]">
                    <Star className="w-3 h-3" />{repo.stargazers_count}
                  </span>
                  <span className="flex items-center gap-1 text-[10px] text-[var(--color-text-muted)]">
                    <GitFork className="w-3 h-3" />{repo.forks_count}
                  </span>
                </div>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-[var(--color-text-muted)] shrink-0 opacity-0 group-hover:opacity-100 transition-opacity ml-2" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Profile Page ───────────────────────────────────────────
export default function Profile() {
  const { getToken } = useAuth();
  const [user, setUser]       = useState(null);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isEditModalOpen, setIsEditModalOpen]   = useState(false);
  const [isPostModalOpen, setIsPostModalOpen]   = useState(false);
  const [isProjectEditModalOpen, setIsProjectEditModalOpen] = useState(false);
  const [editingProject, setEditingProject]     = useState(null);
  const [toast, setToast]                       = useState(null);
  const [readmeModal, setReadmeModal]           = useState(null);
  const [readmeLoading, setReadmeLoading]       = useState(null);
  const [readmeCopied, setReadmeCopied]         = useState(false);
  const [readmeError, setReadmeError]           = useState('');
  const [projectTab, setProjectTab]             = useState('active'); // 'active' or 'closed'
  const [deletingId, setDeletingId]             = useState(null);
  const [closingId, setClosingId]               = useState(null);
  const [projectToDelete, setProjectToDelete]   = useState(null);
  const [showDeleteModal, setShowDeleteModal]   = useState(false);



  const copyReadme = () => {
    if (!readmeModal) return;
    navigator.clipboard.writeText(readmeModal.content);
    setReadmeCopied(true);
    setTimeout(() => setReadmeCopied(false), 2000);
  };

  useEffect(() => {
    const fetchProfileData = async () => {
      try {
        const token = await getToken();
        const config = { headers: { Authorization: `Bearer ${token}` } };
        const [userRes, projectsRes] = await Promise.all([
          axios.get(`${API}/api/users/me`, config),
          axios.get(`${API}/api/projects/me`, config)
        ]);
        setUser(userRes.data);
        setProjects(projectsRes.data);
      } catch (err) {
        console.error('Failed to fetch profile', err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfileData();
  }, [getToken]);

  if (loading) return (
    <div className="flex h-[calc(100vh-80px)] items-center justify-center">
      <Loader2 className="w-10 h-10 text-[var(--color-brand-cyan)] animate-spin" />
    </div>
  );
  if (!user) return <div className="text-center mt-20">Profile not found</div>;

  const handleProfileSave = (updatedUser) => setUser(updatedUser);

  const handleProjectPosted = async () => {
    const token = await getToken();
    const res = await axios.get(`${API}/api/projects/me`, { headers: { Authorization: `Bearer ${token}` } });
    setProjects(res.data);
  };

  const handleCloseProject = async (id) => {
    try {
      setClosingId(id);
      const token = await getToken();
      await axios.put(`${API}/api/projects/${id}`, { status: 'CLOSED' }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setToast('Project closed successfully');
      setTimeout(() => setToast(null), 3000);
      handleProjectPosted();
    } catch (err) {
      console.error(err);
      setToast('Failed to close project');
      setTimeout(() => setToast(null), 3000);
    } finally {
      setClosingId(null);
    }
  };

  const handleDeleteProject = async () => {
    if (!projectToDelete) return;
    try {
      setDeletingId(projectToDelete._id);
      const token = await getToken();
      await axios.delete(`${API}/api/projects/${projectToDelete._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setToast('Project deleted successfully');
      setTimeout(() => setToast(null), 3000);
      handleProjectPosted();
      setShowDeleteModal(false);
      setProjectToDelete(null);
    } catch (err) {
      console.error(err);
      setToast('Failed to delete project');
      setTimeout(() => setToast(null), 3000);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSharePortfolio = () => {
    const url = `${window.location.origin}/portfolio/${user.clerkId}`;
    navigator.clipboard.writeText(url);
    setToast('Portfolio link copied to clipboard!');
    setTimeout(() => setToast(null), 3000);
  };

  const activeProjects = projects.filter(p => p.status !== 'CLOSED');
  const closedProjects = projects.filter(p => p.status === 'CLOSED');

  const displaySkills = user.skills?.length > 0 ? user.skills : ['React', 'Node.js'];

  return (
    <div className="flex justify-center p-8 min-h-[calc(100vh-80px)]">
      <EditProfileModal 
        isOpen={isEditModalOpen} 
        onClose={() => setIsEditModalOpen(false)} 
        initialData={user}
        onSave={handleProfileSave}
      />
      <PostProjectModal 
        isOpen={isPostModalOpen} 
        onClose={() => setIsPostModalOpen(false)} 
        onProjectPosted={handleProjectPosted}
      />
      <EditProjectModal 
        isOpen={isProjectEditModalOpen} 
        onClose={() => setIsProjectEditModalOpen(false)} 
        project={editingProject}
        onProjectUpdated={(updated) => {
          handleProjectPosted();
          setToast(`Project "${updated.title}" updated successfully!`);
          setTimeout(() => setToast(null), 3000);
        }} 
      />

      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[300] bg-green-900/80 border border-green-500/30 text-green-300 px-6 py-3 rounded-xl shadow-xl text-sm flex items-center gap-2 backdrop-blur-sm">
          {toast}
        </div>
      )}

      {/* README Error Toast */}
      {readmeError && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[300] bg-red-900/80 border border-red-500/30 text-red-300 px-6 py-3 rounded-xl shadow-xl text-sm flex items-center gap-2 backdrop-blur-sm">
          ⚠️ {readmeError}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[400] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#131826] border border-white/10 rounded-3xl p-8 max-w-sm w-full shadow-2xl scale-in-center">
            <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mb-6 mx-auto">
              <Trash2 className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-center text-white mb-2">Delete Project?</h3>
            <p className="text-sm text-[var(--color-text-muted)] text-center mb-8 leading-relaxed">
              Are you sure you want to delete <span className="text-white font-bold">"{projectToDelete?.title}"</span>? This action is permanent and will delete all messages and team data.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => { setShowDeleteModal(false); setProjectToDelete(null); }}
                className="flex-1 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold transition-colors text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteProject}
                disabled={deletingId}
                className="flex-1 py-3 rounded-xl bg-red-500 hover:bg-red-600 text-white font-bold transition-colors text-sm flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {deletingId ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}


      <div className="max-w-6xl w-full flex flex-col lg:flex-row gap-8">
        
        {/* ── Left Column ── */}
        <div className="w-full lg:w-[340px] flex-shrink-0 flex flex-col gap-6">

          {/* Avatar card */}
          <div className="bg-[#131826] border border-white/5 rounded-2xl p-8 flex flex-col items-center text-center relative overflow-hidden">
            <div className="absolute top-4 right-4 flex gap-2 z-20">
              <button onClick={handleSharePortfolio} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-[var(--color-brand-cyan)] transition-colors" title="Share Portfolio">
                <Globe className="w-4 h-4" />
              </button>
              <button onClick={() => setIsEditModalOpen(true)} className="p-2 bg-white/5 hover:bg-white/10 rounded-lg text-white transition-colors">
                <Edit3 className="w-4 h-4" />
              </button>
            </div>
            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-32 h-32 bg-[var(--color-brand-cyan)]/20 blur-[50px] rounded-full" />
            
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-[var(--color-brand-cyan)] to-[var(--color-brand-purple)] p-1 mb-4 relative z-10">
              {user.avatarUrl ? (
                <img src={user.avatarUrl} alt="Avatar" className="w-full h-full rounded-full object-cover" />
              ) : (
                <div className="w-full h-full bg-[#0a0e17] rounded-full flex items-center justify-center text-3xl font-bold text-white">
                  {user.name?.charAt(0) || 'U'}
                </div>
              )}
              <div className="absolute bottom-1 right-1 w-4 h-4 rounded-full bg-[#0a0e17] flex items-center justify-center">
                <div className="w-2.5 h-2.5 rounded-full bg-green-500" />
              </div>
            </div>

            <h1 className="text-2xl font-heading font-bold mb-1 relative z-10">{user.name}</h1>
            <p className="text-sm text-[var(--color-text-muted)] mb-1 relative z-10">{user.role || 'Developer'}</p>
            <p className="text-xs text-[var(--color-text-muted)] mb-4 relative z-10">{user.email}</p>
            <p className="text-sm mb-6 leading-relaxed relative z-10">{user.bio || 'Full-Stack Developer passionate about clean code.'}</p>

            {/* GitHub link */}
            {user.githubUsername && (
              <a
                href={`https://github.com/${user.githubUsername}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-2 text-sm text-[var(--color-text-muted)] hover:text-white transition-colors mb-4 relative z-10"
              >
                <GitBranch className="w-4 h-4" />
                @{user.githubUsername}
              </a>
            )}

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border border-green-500/20 bg-green-500/10 text-green-400 text-xs font-medium relative z-10">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
              Open to collaborations
            </div>
          </div>

          {/* Info */}
          <div className="bg-[#131826] border border-white/5 rounded-2xl p-6">
            <h3 className="text-xs font-bold text-[var(--color-text-muted)] tracking-widest uppercase mb-4">Info</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center text-sm">
                <span className="text-[var(--color-text-muted)] flex items-center gap-2"><MapPin className="w-4 h-4" />Location</span>
                <span className="font-medium">{user.location || 'Earth'}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-[var(--color-text-muted)] flex items-center gap-2"><Briefcase className="w-4 h-4" />Experience</span>
                <span className="font-medium">{user.experience || '0 years'}</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-[var(--color-text-muted)] flex items-center gap-2"><FolderGit2 className="w-4 h-4" />Projects</span>
                <span className="font-medium">{projects.length} posted</span>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-[var(--color-text-muted)] flex items-center gap-2"><Star className="w-4 h-4" />Rating</span>
                <span className="font-medium flex items-center gap-1 text-yellow-500"><Star className="w-3.5 h-3.5 fill-current" />5.0/5</span>
              </div>
            </div>
          </div>

          {/* Skills */}
          <div className="bg-[#131826] border border-white/5 rounded-2xl p-6">
            <h3 className="text-xs font-bold text-[var(--color-text-muted)] tracking-widest uppercase mb-4">Skills</h3>
            <div className="flex flex-wrap gap-2">
              {displaySkills.map((skill, i) => (
                <span key={i} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1e2536] border border-white/10 text-white">
                  {typeof skill === 'string' ? skill : skill.name}
                </span>
              ))}
            </div>
          </div>

          {/* GitHub Stats */}
          {user.githubUsername && <GitHubStatsCard username={user.githubUsername} />}
        </div>

        {/* ── Right Column ── */}
        <div className="flex-1 flex flex-col gap-6">

          <div className="bg-[#131826] border border-white/5 rounded-2xl p-8">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-6">
                <h2 className="text-xl font-heading font-bold">My Projects</h2>
                <div className="flex items-center bg-[#0a0e17] rounded-lg p-1 border border-white/5">
                  <button 
                    onClick={() => setProjectTab('active')}
                    className={clsx(
                      "px-4 py-1.5 rounded-md text-xs font-bold transition-all",
                      projectTab === 'active' ? "bg-[var(--color-brand-cyan)] text-[#0a0e17]" : "text-[var(--color-text-muted)] hover:text-white"
                    )}
                  >
                    Active ({activeProjects.length})
                  </button>
                  <button 
                    onClick={() => setProjectTab('closed')}
                    className={clsx(
                      "px-4 py-1.5 rounded-md text-xs font-bold transition-all",
                      projectTab === 'closed' ? "bg-red-500/20 text-red-400" : "text-[var(--color-text-muted)] hover:text-white"
                    )}
                  >
                    Closed ({closedProjects.length})
                  </button>
                </div>
              </div>
              <button 
                onClick={() => setIsPostModalOpen(true)}
                className="px-4 py-2 text-xs font-bold bg-[var(--color-brand-cyan)] text-[#0a0e17] rounded-lg hover:bg-[var(--color-brand-cyan)]/90 transition-colors shadow-[0_0_15px_rgba(0,229,255,0.2)]"
              >
                + New
              </button>
            </div>
            
            <div className="space-y-4">
              {(projectTab === 'active' ? activeProjects : closedProjects).length > 0 ? (
                (projectTab === 'active' ? activeProjects : closedProjects).map((proj) => (
                  <div key={proj._id} className="flex flex-col md:flex-row md:items-center justify-between p-5 rounded-2xl border border-white/5 bg-[#0a0e17] hover:border-[var(--color-brand-cyan)]/30 transition-all group gap-4">
                    <div className="flex items-center gap-4">
                      <div className={clsx(
                        "w-14 h-14 rounded-2xl flex items-center justify-center text-xl font-bold font-heading border border-white/5 shrink-0 shadow-lg",
                        projectTab === 'active' ? "bg-gradient-to-br from-blue-500/20 to-purple-500/20 text-white" : "bg-white/5 text-[var(--color-text-muted)]"
                      )}>
                        {proj.title.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-base text-white mb-1 flex items-center gap-2">
                          {proj.title}
                          {proj.githubUrl && (
                            <a href={proj.githubUrl} target="_blank" rel="noreferrer" className="text-[var(--color-text-muted)] hover:text-white transition-colors">
                              <GitBranch className="w-4 h-4" />
                            </a>
                          )}
                        </h4>
                        <p className="text-xs text-[var(--color-text-muted)] leading-relaxed max-w-md">{proj.description?.substring(0, 100)}...</p>
                        <div className="flex items-center gap-4 mt-2">
                          {proj.slots !== undefined && proj.status !== 'CLOSED' && (
                            <div className="flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-[var(--color-brand-cyan)]" />
                              <p className="text-[11px] text-[var(--color-text-muted)] font-medium">
                                <span className="text-[var(--color-brand-cyan)] font-bold">{proj.slots}</span> slots remaining
                              </p>
                            </div>
                          )}
                          <div className={clsx(
                            "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border",
                            proj.status === 'CLOSED' ? "bg-red-500/10 text-red-500 border-red-500/20" : "bg-green-500/10 text-green-500 border-green-500/20"
                          )}>
                            {proj.status === 'CLOSED' ? <Lock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                            {proj.status}
                          </div>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 md:self-center">
                      <button 
                        onClick={() => { setEditingProject(proj); setIsProjectEditModalOpen(true); }}
                        className="flex-1 md:flex-none text-[11px] font-bold px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-white border border-white/10 transition-all flex items-center gap-2 justify-center"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      
                      {proj.status !== 'CLOSED' ? (
                        <button 
                          onClick={() => handleCloseProject(proj._id)}
                          disabled={closingId === proj._id}
                          className="flex-1 md:flex-none text-[11px] font-bold px-4 py-2 rounded-xl bg-orange-500/10 hover:bg-orange-500 text-orange-500 hover:text-white border border-orange-500/20 transition-all flex items-center gap-2 justify-center disabled:opacity-50"
                        >
                          {closingId === proj._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
                          Close
                        </button>
                      ) : (
                        <button 
                          onClick={() => { setProjectToDelete(proj); setShowDeleteModal(true); }}
                          disabled={deletingId === proj._id}
                          className="flex-1 md:flex-none text-[11px] font-bold px-4 py-2 rounded-xl bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white border border-red-500/20 transition-all flex items-center gap-2 justify-center disabled:opacity-50"
                        >
                          {deletingId === proj._id ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                          Delete
                        </button>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-16 bg-[#0a0e17] rounded-3xl border border-dashed border-white/10">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
                    <FolderGit2 className="w-8 h-8 text-[var(--color-text-muted)] opacity-20" />
                  </div>
                  <p className="text-sm text-[var(--color-text-muted)] mb-2">
                    {projectTab === 'active' ? "No active projects found." : "No closed projects found."}
                  </p>
                  {projectTab === 'active' && (
                    <button onClick={() => setIsPostModalOpen(true)} className="text-[var(--color-brand-cyan)] text-xs font-bold hover:underline">
                      Post your first project now
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* GitHub Contribution Graph (full width) */}
          {user.githubUsername && (
            <div className="bg-[#131826] border border-white/5 rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <GitBranch className="w-5 h-5 text-white" />
                <h3 className="text-lg font-bold">GitHub Activity</h3>
                <a href={`https://github.com/${user.githubUsername}`} target="_blank" rel="noreferrer" className="ml-auto text-xs text-[var(--color-brand-cyan)] hover:underline flex items-center gap-1">
                  Open profile <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <img
                src={`https://github-readme-activity-graph.vercel.app/graph?username=${user.githubUsername}&bg_color=0a0e17&color=00e5ff&line=00e5ff&point=ffffff&area=true&hide_border=true`}
                alt="GitHub Activity Graph"
                className="w-full rounded-xl"
                onError={e => { e.target.style.display = 'none'; }}
              />
              <div className="mt-4 flex gap-3 overflow-x-auto pb-1">
                <img
                  src={`https://github-readme-stats.vercel.app/api/top-langs/?username=${user.githubUsername}&layout=compact&theme=transparent&bg_color=0a0e17&title_color=00e5ff&text_color=aebac1&icon_color=00e5ff&border_color=ffffff10&langs_count=6`}
                  alt="Top Languages"
                  className="h-36 rounded-xl"
                  onError={e => { e.target.style.display = 'none'; }}
                />
                <img
                  src={`https://github-readme-streak-stats.herokuapp.com?user=${user.githubUsername}&theme=transparent&background=0a0e17&ring=00e5ff&fire=00e5ff&currStreakLabel=00e5ff&sideLabels=aebac1&dates=aebac1&border=ffffff10`}
                  alt="GitHub Streak"
                  className="h-36 rounded-xl"
                  onError={e => { e.target.style.display = 'none'; }}
                />
              </div>
            </div>
          )}

          {/* Prompt to connect GitHub if not set */}
          {!user.githubUsername && (
            <div className="bg-[#131826] border border-white/10 rounded-2xl p-8 flex flex-col items-center text-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-[#24292f] flex items-center justify-center">
                <GitBranch className="w-8 h-8 text-white" />
              </div>
              <div>
                <h3 className="text-lg font-bold mb-1">Connect GitHub</h3>
                <p className="text-sm text-[var(--color-text-muted)]">Add your GitHub username in profile settings to show your repos, contribution graph, and language stats.</p>
              </div>
              <button
                onClick={() => setIsEditModalOpen(true)}
                className="px-5 py-2.5 rounded-xl text-sm font-bold bg-[#24292f] hover:bg-[#30373e] border border-white/10 text-white transition-colors flex items-center gap-2"
              >
                <GitBranch className="w-4 h-4" /> Connect GitHub
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}
