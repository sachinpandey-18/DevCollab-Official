import { useState, useEffect } from 'react';
import { Search, Plus, ExternalLink, MessageSquare, MapPin, X, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import { useSocket } from '../context/SocketContext';
import PostProjectModal from '../components/PostProjectModal';
import EditProjectModal from '../components/EditProjectModal';
import { useNavigate } from 'react-router-dom';

const FILTERS = {
  Status: ['All', 'ACTIVE'],
  TechStack: ['React', 'TypeScript', 'Python', 'Node.js', 'Rust', 'Go', 'Flutter'],
  Difficulty: ['All', 'Beginner', 'Intermediate', 'Advanced'],
  Category: ['All', 'AI/ML', 'Web App', 'Mobile', 'Open Source', 'Startup']
};

export default function Discover() {
  const { getToken, userId: currentUserId } = useAuth();
  const [projects, setProjects] = useState([]);
  const [developers, setDevelopers] = useState([]);
  const [activeTab, setActiveTab] = useState('projects');
  
  const [activeFilters, setActiveFilters] = useState({
    Status: 'All',
    TechStack: [],
    Difficulty: 'All',
    Category: 'All'
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [toast, setToast]             = useState(null);
  const [selectedDeveloper, setSelectedDeveloper] = useState(null);
  const [mySkills, setMySkills]       = useState([]);  // for match score
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const token = await getToken();
        // Use /others to exclude own projects
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/projects/others`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setProjects(res.data);
      } catch (err) {
        console.error('Failed to fetch projects', err);
      }
    };
    fetchProjects();
  }, [getToken]);

  // Fetch current user's skills for match score
  useEffect(() => {
    const fetchMe = async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/users/me`, { headers: { Authorization: `Bearer ${token}` } });
        setMySkills(res.data.skills || []);
      } catch { /* non-critical */ }
    };
    fetchMe();
  }, [getToken]);

  // Local match score: 0-100 based on skill overlap
  const getMatchScore = (project) => {
    if (!mySkills.length) return null;
    const projSkills = (project.requiredSkills || []).map(s => s.toLowerCase());
    if (!projSkills.length) return null;
    const mySet = new Set(mySkills.map(s => s.toLowerCase()));
    const overlap = projSkills.filter(s => mySet.has(s)).length;
    return Math.round((overlap / projSkills.length) * 100);
  };


  useEffect(() => {
    if (activeTab === 'developers' && developers.length === 0) {
      const fetchDevs = async () => {
        try {
          const token = await getToken();
          const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/users`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setDevelopers(res.data.filter(u => u.clerkId !== currentUserId));
        } catch (err) {
          console.error('Failed to fetch devs', err);
        }
      };
      fetchDevs();
    }
  }, [activeTab, developers.length, getToken]);

  const { socket } = useSocket() || {};

  useEffect(() => {
    if (!socket) return;
    socket.on('new_project', (project) => {
      if (project.ownerId !== currentUserId) {
        setProjects((prev) => [project, ...prev]);
      }
    });
    // Real-time slot update when someone accepts a collab
    socket.on('project_updated', (updatedProject) => {
      setProjects(prev => {
        // Remove if CLOSED, otherwise update slot count
        if (updatedProject.status === 'CLOSED') {
          return prev.filter(p => p._id !== updatedProject._id);
        }
        return prev.map(p => p._id === updatedProject._id ? { ...p, slots: updatedProject.slots, status: updatedProject.status } : p);
      });
    });
    socket.on('project_deleted', ({ projectId }) => {
      setProjects(prev => prev.filter(p => p._id !== projectId));
    });
    return () => {
      socket.off('new_project');
      socket.off('project_updated');
      socket.off('project_deleted');
    };
  }, [socket]);

  const toggleFilter = (category, value) => {
    if (Array.isArray(activeFilters[category])) {
      setActiveFilters(prev => ({
        ...prev,
        [category]: prev[category].includes(value) 
          ? prev[category].filter(v => v !== value)
          : [...prev[category], value]
      }));
    } else {
      setActiveFilters(prev => ({ ...prev, [category]: value }));
    }
  };

  const handleRequestCollab = async (project) => {
    try {
      const token = await getToken();
      await axios.post(`${import.meta.env.VITE_API_URL}/api/projects/${project._id}/request-collab`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setToast(`Collaboration request sent to ${project.title} owners. A direct message has been initiated!`);
      setTimeout(() => setToast(null), 5000);
    } catch (err) {
      console.error('Failed to request collab', err);
      setToast('Failed to send request. Please try again.');
      setTimeout(() => setToast(null), 5000);
    }
  };

  const filteredProjects = projects.filter(project => {
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const titleMatch = project.title.toLowerCase().includes(query);
      const descMatch = project.description.toLowerCase().includes(query);
      const skillsMatch = project.requiredSkills?.some(s => s.toLowerCase().includes(query));
      if (!titleMatch && !descMatch && !skillsMatch) return false;
    }

    if (activeFilters.Status !== 'All') {
      const filterStatus = activeFilters.Status === 'ACTIVE' ? 'OPEN' : activeFilters.Status;
      if (project.status !== filterStatus) return false;
    }
    if (activeFilters.Category && activeFilters.Category !== 'All' && project.category !== activeFilters.Category) return false;
    if (activeFilters.Difficulty && activeFilters.Difficulty !== 'All' && project.difficulty !== activeFilters.Difficulty) return false;
    if (activeFilters.TechStack && activeFilters.TechStack.length > 0) {
      if (!project.requiredSkills) return false;
      const hasMatchingSkill = project.requiredSkills.some(skill => 
        activeFilters.TechStack.some(f => f.toLowerCase() === skill.toLowerCase())
      );
      if (!hasMatchingSkill) return false;
    }
    return true;
  });

  const filteredDevelopers = developers.filter(dev => {
    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const nameMatch = (dev.name || '').toLowerCase().includes(query);
      const bioMatch = (dev.bio || '').toLowerCase().includes(query);
      const skillsMatch = dev.skills?.some(s => s.toLowerCase().includes(query));
      if (!nameMatch && !bioMatch && !skillsMatch) return false;
    }

    if (activeFilters.TechStack && activeFilters.TechStack.length > 0) {
      if (!dev.skills || dev.skills.length === 0) return false;
      const hasMatchingSkill = dev.skills.some(skill => activeFilters.TechStack.includes(skill));
      if (!hasMatchingSkill) return false;
    }
    return true;
  });

  return (
    <div className="flex min-h-[calc(100vh-80px)]">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-50 bg-[#0a0e17] border border-[var(--color-brand-cyan)] text-white px-6 py-3 rounded-full shadow-[0_0_20px_rgba(0,229,255,0.2)] flex items-center gap-3 animate-in fade-in slide-in-from-top-4">
          <MessageSquare className="w-5 h-5 text-[var(--color-brand-cyan)]" />
          <span className="text-sm font-medium">{toast}</span>
        </div>
      )}

      {/* Sidebar Filters */}
      <div className="w-[280px] flex-shrink-0 border-r border-white/5 bg-[var(--color-bg-dark)] p-6 overflow-y-auto">
        <h2 className="text-xs font-bold text-[var(--color-text-muted)] tracking-widest uppercase mb-8">Filters</h2>
        
        {Object.entries(FILTERS).map(([category, options]) => (
          <div key={category} className="mb-8">
            <h3 className="text-sm font-medium mb-4 text-white">{category.replace(/([A-Z])/g, ' $1').trim()}</h3>
            <div className="flex flex-wrap gap-2">
              {options.map(opt => {
                const isActive = Array.isArray(activeFilters[category]) 
                  ? activeFilters[category].includes(opt)
                  : activeFilters[category] === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => toggleFilter(category, opt)}
                    className={clsx(
                      'px-3 py-1.5 rounded-full text-xs font-medium border transition-colors',
                      isActive 
                        ? 'border-[var(--color-brand-cyan)] bg-[var(--color-brand-cyan)]/10 text-[var(--color-brand-cyan)]' 
                        : 'border-white/10 text-[var(--color-text-muted)] hover:border-white/30 hover:text-white'
                    )}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Main Area */}
      <div className="flex-1 p-8 bg-[#0b0e14] overflow-y-auto">
        <div className="max-w-6xl mx-auto">
          {/* Top Bar */}
          <div className="flex flex-col md:flex-row items-center gap-4 mb-8">
            <div className="relative flex-1 max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--color-text-muted)]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects, skills..."
                className="w-full bg-[#131826] border border-white/10 rounded-full py-3 pl-12 pr-4 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors placeholder:text-[var(--color-text-muted)]"
              />
            </div>
            <div className="flex items-center gap-2 bg-[#131826] p-1 rounded-full border border-white/5">
              <button 
                onClick={() => setActiveTab('projects')}
                className={clsx(
                  "px-6 py-2 rounded-full text-sm font-medium transition-colors",
                  activeTab === 'projects' ? "bg-white/10 text-white" : "text-[var(--color-text-muted)] hover:text-white"
                )}
              >
                Projects
              </button>
              <button 
                onClick={() => setActiveTab('developers')}
                className={clsx(
                  "px-6 py-2 rounded-full text-sm font-medium transition-colors",
                  activeTab === 'developers' ? "bg-white/10 text-white" : "text-[var(--color-text-muted)] hover:text-white"
                )}
              >
                Developers
              </button>
            </div>
            {activeTab === 'projects' && (
              <button 
                onClick={() => setIsModalOpen(true)}
                className="px-6 py-2.5 rounded-full text-sm font-bold bg-[var(--color-brand-cyan)] text-[#0a0e17] flex items-center gap-2 hover:bg-[var(--color-brand-cyan)]/90 transition-colors shadow-[0_0_15px_rgba(0,229,255,0.2)] ml-auto"
              >
                <Plus className="w-4 h-4" /> Post
              </button>
            )}
          </div>

          <p className="text-sm text-[var(--color-text-muted)] mb-6">
            Showing <span className="text-white font-bold">{activeTab === 'projects' ? filteredProjects.length + ' projects' : filteredDevelopers.length + ' developers'}</span> matching filters
          </p>

          {/* Grid Area */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeTab === 'projects' && filteredProjects.map(project => (
              <div key={project._id} className="h-full">
                <div className="h-full bg-[#131826] border border-white/5 rounded-2xl p-6 hover:border-[var(--color-brand-cyan)]/40 hover:bg-[#1a2135] transition-all duration-300 flex flex-col group shadow-lg hover:shadow-[0_20px_40px_-15px_rgba(0,0,0,0.4)] will-change-transform hover:-translate-y-2 relative z-10">
                  <div className="flex justify-between items-start mb-4">
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center font-heading font-bold text-lg text-white bg-blue-500`}>
                      {project.title.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="flex items-center gap-2">
                      <div className={clsx(
                        "px-2.5 py-1 text-[10px] font-black uppercase tracking-wider rounded-lg border shadow-sm",
                        project.status === 'CLOSED' ? "bg-red-500/10 text-red-500 border-red-500/20" : "bg-green-500/10 text-green-500 border-green-500/20"
                      )}>
                        {project.status === 'CLOSED' ? 'CLOSED' : 'ACTIVE'}
                      </div>
                    </div>
                  </div>
                  
                  <h3 className="font-heading font-bold text-lg mb-2">{project.title}</h3>
                  <p className="text-[var(--color-text-muted)] text-sm mb-6 flex-1 line-clamp-2">{project.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-6">
                    {project.requiredSkills && project.requiredSkills.map(tag => (
                      <span key={tag} className="px-2.5 py-1 rounded-md text-xs font-medium bg-[#1e2536] text-white">
                        {tag}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-4 border-t border-white/5 mt-auto">
                    <div className="flex -space-x-2">
                      <div className="w-8 h-8 rounded-full bg-[#2a364b] border-2 border-[#131826] flex items-center justify-center text-[10px] font-bold text-white z-10">
                        {project.ownerId ? project.ownerId.substring(project.ownerId.length - 2).toUpperCase() : 'U'}
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-medium text-[var(--color-text-muted)]">
                        <span className="text-[var(--color-brand-cyan)] font-bold">{project.slots}</span> slots open
                      </span>
                    </div>
                  </div>

                  {/* Hover Actions */}
                  <div className="mt-4 pt-4 border-t border-white/5 hidden group-hover:flex items-center gap-3 animate-in fade-in">
                    <button 
                      onClick={() => handleRequestCollab(project)}
                      className="flex-1 bg-[var(--color-brand-cyan)] text-[#0a0e17] py-2 rounded-lg text-xs font-bold hover:bg-[var(--color-brand-cyan)]/90 transition-colors"
                    >
                      Request Collab
                    </button>
                    <button 
                      onClick={() => navigate('/messages', { state: { targetUserId: project.ownerId } })}
                      className="px-3 py-2 border border-[var(--color-brand-cyan)]/30 text-[var(--color-brand-cyan)] hover:bg-[var(--color-brand-cyan)]/10 rounded-lg transition-colors flex items-center justify-center"
                      title="Direct Message"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </button>
                    <a href={project.githubUrl} target="_blank" rel="noreferrer" className="px-3 py-2 border border-white/10 rounded-lg text-[var(--color-text-muted)] hover:text-white hover:border-white/30 transition-colors flex items-center justify-center">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  </div>
                </div>
              </div>
            ))}

            {activeTab === 'developers' && filteredDevelopers.map(dev => (
              <div key={dev.clerkId} className="bg-[#131826] border border-white/5 rounded-2xl p-6 hover:border-white/20 transition-all flex flex-col items-center text-center group">
                <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 p-1 mb-4">
                  <div className="w-full h-full rounded-full bg-[#131826] flex items-center justify-center border-2 border-transparent overflow-hidden">
                    {dev.imageUrl ? (
                      <img src={dev.imageUrl} alt={dev.name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-xl font-bold text-white">{dev.name ? dev.name.substring(0, 2).toUpperCase() : 'U'}</span>
                    )}
                  </div>
                </div>
                
                <h3 className="font-heading font-bold text-lg mb-1">{dev.name}</h3>
                <p className="text-[var(--color-brand-cyan)] text-sm font-medium mb-3">{dev.bio || 'Developer'}</p>
                <div className="flex items-center gap-1 text-xs text-[var(--color-text-muted)] mb-4">
                  <MapPin className="w-3 h-3" /> {dev.location || 'Remote'}
                </div>

                <div className="flex flex-wrap justify-center gap-2 mb-6">
                  {dev.skills && dev.skills.slice(0, 3).map(skill => (
                    <span key={skill} className="px-2 py-1 rounded-md text-[10px] font-medium bg-[#1e2536] text-white">
                      {skill}
                    </span>
                  ))}
                  {dev.skills && dev.skills.length > 3 && (
                    <span className="px-2 py-1 rounded-md text-[10px] font-medium bg-[#1e2536] text-[var(--color-text-muted)]">
                      +{dev.skills.length - 3}
                    </span>
                  )}
                </div>

                <div className="w-full flex items-center gap-2 mt-auto">
                  <button 
                    onClick={() => setSelectedDeveloper(dev)}
                    className="flex-1 bg-white/5 text-white py-2 rounded-lg text-xs font-bold hover:bg-white/10 transition-colors"
                  >
                    View Profile
                  </button>
                  <button 
                    onClick={() => navigate('/messages', { state: { targetUserId: dev.clerkId } })}
                    className="px-3 py-2 border border-[var(--color-brand-cyan)]/30 text-[var(--color-brand-cyan)] hover:bg-[var(--color-brand-cyan)]/10 rounded-lg transition-colors flex items-center justify-center"
                    title="Direct Message"
                  >
                    <MessageSquare className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <PostProjectModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
      

      {/* Developer Profile Modal */}
      {selectedDeveloper && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#131826] border border-white/10 rounded-3xl p-8 max-w-lg w-full shadow-2xl relative">
            <button 
              onClick={() => setSelectedDeveloper(null)}
              className="absolute top-6 right-6 text-[var(--color-text-muted)] hover:text-white transition-colors"
            >
              <X className="w-6 h-6" />
            </button>
            
            <div className="flex flex-col items-center mb-6">
              <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-purple-500 to-blue-500 p-1 mb-4">
                <div className="w-full h-full rounded-full bg-[#131826] flex items-center justify-center border-2 border-transparent overflow-hidden">
                  {selectedDeveloper.imageUrl ? (
                    <img src={selectedDeveloper.imageUrl} alt={selectedDeveloper.name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-2xl font-bold text-white">{selectedDeveloper.name ? selectedDeveloper.name.substring(0, 2).toUpperCase() : 'U'}</span>
                  )}
                </div>
              </div>
              <h2 className="text-2xl font-bold text-white mb-1">{selectedDeveloper.name}</h2>
              <p className="text-[var(--color-brand-cyan)] font-medium">{selectedDeveloper.bio || 'Full Stack Developer'}</p>
              <div className="flex items-center gap-1 text-sm text-[var(--color-text-muted)] mt-2">
                <MapPin className="w-4 h-4" /> {selectedDeveloper.location || 'Remote'}
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-sm font-bold text-white mb-3">Skills</h3>
              <div className="flex flex-wrap gap-2">
                {selectedDeveloper.skills && selectedDeveloper.skills.map(skill => (
                  <span key={skill} className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1e2536] text-white">
                    {skill}
                  </span>
                ))}
                {(!selectedDeveloper.skills || selectedDeveloper.skills.length === 0) && (
                  <span className="text-sm text-[var(--color-text-muted)]">No skills listed yet.</span>
                )}
              </div>
            </div>

            <button 
              onClick={() => {
                navigate('/messages', { state: { targetUserId: selectedDeveloper.clerkId } });
                setSelectedDeveloper(null);
              }}
              className="w-full py-3 bg-[var(--color-brand-cyan)] text-[#0a0e17] rounded-xl font-bold hover:bg-[var(--color-brand-cyan)]/90 transition-colors flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-5 h-5" /> Send Message
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
