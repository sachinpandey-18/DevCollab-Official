import { useState, useEffect } from 'react';
import { Heart, MessageCircle, Star, Briefcase, Zap, CheckCircle2, Bell, X, Crown, Users, Loader2, AlertCircle } from 'lucide-react';
import clsx from 'clsx';
import axios from 'axios';
import { useAuth } from '@clerk/clerk-react';
import { useSocket } from '../context/SocketContext';

export default function Notifications() {
  const { getToken } = useAuth();
  const { socket, setUnreadNotifications } = useSocket() || {};
  const [notifications, setNotifications] = useState([]);

  // Group setup modal state
  const [groupSetupModal, setGroupSetupModal] = useState(null); // { notification, projectTitle }
  const [groupName, setGroupName] = useState('');
  const [groupDescription, setGroupDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [acceptingId, setAcceptingId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotifications(res.data);
      } catch (err) {
        console.error('Failed to fetch notifications', err);
      }
    };
    fetchNotifications();
  }, [getToken]);

  const markAllRead = async () => {
    try {
      const token = await getToken();
      await axios.put(`${import.meta.env.VITE_API_URL}/api/notifications/read-all`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setNotifications(notifications.map(n => ({ ...n, read: true })));
      if (setUnreadNotifications) setUnreadNotifications(0);
    } catch (err) {
      console.error('Failed to mark as read', err);
    }
  };

  // ── Open the group setup modal or just accept if group exists ──
  const handleAcceptClick = async (notification) => {
    setAcceptingId(notification._id);
    try {
      const token = await getToken();
      
      // 1. Fetch project to check collaborators
      const projRes = await axios.get(`${import.meta.env.VITE_API_URL}/api/projects/others`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      // Note: /others might not include it if I'm the owner. Let's use a specific endpoint or check my projects.
      const myProjsRes = await axios.get(`${import.meta.env.VITE_API_URL}/api/projects/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const project = myProjsRes.data?.find(p => p._id === notification.relatedId);
      if (project && project.collaborators.includes(notification.senderId)) {
        setToast(`${notification.senderName} is already a member of this project.`);
        setTimeout(() => setToast(null), 3000);
        // Just mark as read
        await axios.put(`${import.meta.env.VITE_API_URL}/api/notifications/read-all`, {}, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setNotifications(prev => prev.map(n => n._id === notification._id ? { ...n, read: true } : n));
        return;
      }

      // 2. Check if group exists
      const groupsRes = await axios.get(`${import.meta.env.VITE_API_URL}/api/groups/me`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const existingGroup = groupsRes.data?.find(g => g.projectId === notification.relatedId);

      if (existingGroup) {
        await acceptCollab(notification, existingGroup.name, existingGroup.description || '');
      } else {
        setGroupSetupModal({ notification, projectTitle: notification.highlight });
        setGroupName(`${notification.highlight} Team`);
        setGroupDescription(`Official collaboration group for ${notification.highlight}`);
      }
    } catch (err) {
      console.error('Error in handleAcceptClick', err);
      // Fallback
      setGroupSetupModal({ notification, projectTitle: notification.highlight });
      setGroupName(`${notification.highlight} Team`);
      setGroupDescription(`Official collaboration group for ${notification.highlight}`);
    } finally {
      setAcceptingId(null);
    }
  };

  const acceptCollab = async (notification, gName, gDesc) => {
    setSubmitting(true);
    try {
      const token = await getToken();
      await axios.post(
        `${import.meta.env.VITE_API_URL}/api/projects/${notification.relatedId}/accept-collab`,
        {
          requesterId: notification.senderId,
          notificationId: notification._id,
          groupName: gName,
          groupDescription: gDesc
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setNotifications(prev =>
        prev.map(n => n._id === notification._id ? { ...n, read: true } : n)
      );
      if (setUnreadNotifications) setUnreadNotifications(prev => Math.max(0, prev - 1));
      setGroupSetupModal(null);
    } catch (err) {
      console.error('Failed to accept collab', err);
    } finally {
      setSubmitting(false);
    }
  };

  const getIconAndBg = (type) => {
    switch (type) {
      case 'request': return { icon: <Briefcase className="w-4 h-4 text-teal-400" />, bg: 'bg-teal-400/10 border-teal-400/20' };
      case 'message': return { icon: <MessageCircle className="w-4 h-4 text-purple-400 fill-current" />, bg: 'bg-purple-500/10 border-purple-500/20' };
      case 'accept':  return { icon: <CheckCircle2 className="w-4 h-4 text-green-400" />, bg: 'bg-green-400/10 border-green-400/20' };
      default:        return { icon: <Bell className="w-4 h-4 text-orange-400" />, bg: 'bg-orange-400/10 border-orange-400/20' };
    }
  };

  return (
    <div className="flex justify-center p-8 min-h-[calc(100vh-80px)] relative">
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[300] bg-[#131826] border border-[var(--color-brand-cyan)]/30 text-[var(--color-brand-cyan)] px-6 py-3 rounded-2xl shadow-[0_0_30px_rgba(0,229,255,0.2)] text-sm flex items-center gap-2 backdrop-blur-md animate-in fade-in slide-in-from-top-4">
          <AlertCircle className="w-4 h-4" />
          {toast}
        </div>
      )}
      
      <div className="max-w-4xl w-full">
        
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-heading font-bold">Notifications</h1>
          <button onClick={markAllRead} className="px-4 py-2 rounded-full text-xs font-medium border border-white/10 text-[var(--color-text-muted)] hover:text-white hover:border-white/30 transition-colors">
            Mark all read
          </button>
        </div>

        <div className="flex flex-col gap-3">
          {notifications.length > 0 ? notifications.map((notif) => {
            const { icon, bg } = getIconAndBg(notif.type);
            return (
              <div 
                key={notif._id}
                className={clsx(
                  "flex items-center gap-4 p-5 rounded-2xl border transition-colors",
                  !notif.read ? "bg-[#131826] border-white/10" : "bg-[#0a0e17] border-white/5 opacity-80"
                )}
              >
                <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${bg} border`}>
                  {icon}
                </div>
                
                <div className="flex-1 min-w-0">
                  <p className="text-sm">
                    <span className="font-bold text-white">{notif.senderName || 'User'}</span>
                    {' '}
                    <span className="text-[var(--color-text-muted)]">{notif.text}</span>
                    {' '}
                    <span className="font-bold text-white">{notif.highlight}</span>
                  </p>
                  <p className="text-xs text-[var(--color-text-muted)] mt-1">Just now</p>
                </div>

                {notif.type === 'request' && !notif.read && (
                  <button 
                    onClick={() => handleAcceptClick(notif)}
                    disabled={acceptingId === notif._id}
                    className="px-4 py-2 bg-[var(--color-brand-cyan)] text-[#0a0e17] text-xs font-bold rounded-lg hover:bg-[var(--color-brand-cyan)]/90 transition-colors whitespace-nowrap disabled:opacity-50 flex items-center gap-2"
                  >
                    {acceptingId === notif._id ? <Loader2 className="w-3 h-3 animate-spin" /> : null}
                    {acceptingId === notif._id ? 'Checking...' : 'Accept'}
                  </button>
                )}

                {!notif.read && notif.type !== 'request' && (
                  <div className="w-2 h-2 rounded-full bg-[var(--color-brand-cyan)] flex-shrink-0 shadow-[0_0_8px_rgba(0,229,255,0.8)]"></div>
                )}
              </div>
            );
          }) : (
            <div className="text-center p-8 text-[var(--color-text-muted)]">No notifications yet.</div>
          )}
        </div>

      </div>

      {/* ── Group Setup Modal ── */}
      {groupSetupModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-md p-4">
          <div className="bg-[#131826] border border-white/10 rounded-3xl p-8 max-w-md w-full shadow-2xl relative animate-in fade-in zoom-in-95">
            
            <button
              onClick={() => setGroupSetupModal(null)}
              className="absolute top-5 right-5 text-[var(--color-text-muted)] hover:text-white transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-6">
              <div className="w-12 h-12 rounded-xl bg-[var(--color-brand-cyan)]/10 border border-[var(--color-brand-cyan)]/20 flex items-center justify-center">
                <Users className="w-6 h-6 text-[var(--color-brand-cyan)]" />
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">Setup Group</h2>
                <p className="text-sm text-[var(--color-text-muted)]">Initialize your project team chat</p>
              </div>
            </div>

            <div className="space-y-4 mb-8">
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Group Name</label>
                <input 
                  type="text"
                  value={groupName}
                  onChange={(e) => setGroupName(e.target.value)}
                  className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
                  placeholder="e.g. Awesome Project Team"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[var(--color-text-muted)] uppercase tracking-wider mb-2">Description</label>
                <textarea 
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  rows={3}
                  className="w-full bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors resize-none"
                  placeholder="What is this group about?"
                />
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setGroupSetupModal(null)}
                className="flex-1 py-3 text-sm font-medium text-[var(--color-text-muted)] bg-white/5 hover:bg-white/10 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={() => acceptCollab(groupSetupModal.notification, groupName, groupDescription)}
                disabled={submitting || !groupName.trim()}
                className="flex-1 py-3 text-sm font-bold text-[#0a0e17] bg-[var(--color-brand-cyan)] hover:bg-[var(--color-brand-cyan)]/90 rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {submitting ? 'Setting up...' : 'Create Group'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
