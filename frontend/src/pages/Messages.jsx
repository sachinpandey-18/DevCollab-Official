import { useState, useEffect } from 'react';
import { Search, MoreVertical, Phone, Video, Send, Smile, Paperclip, Check, CheckCheck, Plus, Users, Calendar, X, Trash2, Crown, Layout, Code, ListTodo, PlusCircle, AlertCircle, Loader2 } from 'lucide-react';
import clsx from 'clsx';
import { useSocket } from '../context/SocketContext';
import { useAuth } from '@clerk/clerk-react';
import axios from 'axios';
import VideoCallOverlay from '../components/VideoCallOverlay';
import { useLocation } from 'react-router-dom';

export default function Messages() {
  const { socket, setUnreadMessages } = useSocket() || {};
  const { userId, getToken } = useAuth();
  const location = useLocation();
  
  const [contacts, setContacts] = useState([]);
  const [activeContact, setActiveContact] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [showMeetingModal, setShowMeetingModal] = useState(false);
  const [meetingTitle, setMeetingTitle] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  
  const [preJoinMeeting, setPreJoinMeeting] = useState(null);
  const [isWaitingInLobby, setIsWaitingInLobby] = useState(false);
  const [joinRequests, setJoinRequests] = useState([]);
  const [showAddChatModal, setShowAddChatModal] = useState(false);
  const [searchUserQuery, setSearchUserQuery] = useState('');
  const [allUsers, setAllUsers] = useState([]);
  const [showOptions, setShowOptions] = useState(false);
  const [toast, setToast] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showLeaderModal, setShowLeaderModal] = useState(false);
  const [groupMembers, setGroupMembers] = useState([]);
  const [loadingLeaderChange, setLoadingLeaderChange] = useState(false);
  const [contactToDelete, setContactToDelete] = useState(null);
  const [deletingChat, setDeletingChat] = useState(false);
  const filteredUsers = allUsers.filter(u => 
    u.name?.toLowerCase().includes(searchUserQuery.toLowerCase()) || 
    u.clerkId?.toLowerCase().includes(searchUserQuery.toLowerCase())
  );
  
  const [activeCall, setActiveCall] = useState(null);
  const [incomingCallOffer, setIncomingCallOffer] = useState(null);
  const [attachment, setAttachment] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [searchSidebarQuery, setSearchSidebarQuery] = useState('');
  const [activeTab, setActiveTab] = useState('chat'); // 'chat', 'roadmap', 'code'
  const [tasks, setTasks] = useState([]);
  const [sharedCode, setSharedCode] = useState('');
  const [isSavingCode, setIsSavingCode] = useState(false);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [isAddingTask, setIsAddingTask] = useState(false);

  const EMOJIS = ['👍','❤️','😂','😮','😢','🙏','🔥','✅','💡','🚀','⭐','🎉','👏','💪','🤝','😊','🤔','👀','💯','✨'];

  const startAudioCall = () => {
    if (!activeContact) return;
    setActiveCall({ isIncoming: false, targetId: activeContact.id, type: 'audio' });
  };

  useEffect(() => {
    const fetchContacts = async () => {
      try {
        const token = await getToken();
        const config = { headers: { Authorization: `Bearer ${token}` } };
        
        const [usersRes, groupsRes] = await Promise.all([
          axios.get(`${import.meta.env.VITE_API_URL}/api/users`, config),
          axios.get(`${import.meta.env.VITE_API_URL}/api/groups/me`, config)
        ]);

        const formattedUsers = usersRes.data
          .filter(u => u.clerkId !== userId) // Filter out current user
          .map(u => ({
            id: u.clerkId,
            name: u.name || 'Unknown User',
            role: u.bio || 'Developer',
            avatar: u.name ? u.name.substring(0,2).toUpperCase() : 'U',
            color: 'bg-[var(--color-brand-cyan)]/20 text-[var(--color-brand-cyan)]',
            isGroup: false,
            unread: 0,
            online: true 
          }));

        const formattedGroups = groupsRes.data.map(g => ({
          id: g._id,
          name: g.name,
          role: 'Team Collaboration',
          avatar: 'GC',
          color: 'bg-[var(--color-brand-purple)]/20 text-[var(--color-brand-purple)]',
          isGroup: true,
          unread: 0,
          online: false,
          adminName: g.adminName,
          adminId: g.adminId,
          teamLeaderId: g.teamLeaderId,
          members: g.members,
          description: g.description,
          tasks: g.tasks || [],
          sharedCode: g.sharedCode || ''
        }));

        const mergedContacts = [...formattedGroups, ...formattedUsers];
        setContacts(mergedContacts);
        
        if (location.state?.targetUserId) {
          const target = mergedContacts.find(c => c.id === location.state.targetUserId);
          if (target) {
            setActiveContact(target);
          } else if (mergedContacts.length > 0) {
            setActiveContact(mergedContacts[0]);
          }
        } else if (mergedContacts.length > 0) {
          setActiveContact(mergedContacts[0]);
        }
        
        // Reset tab when switching contact
        setActiveTab('chat');
        if (socket) {
          formattedGroups.forEach(g => {
            socket.emit('join_group_room', g.id);
          });
        }
      } catch (err) {
        console.error('Failed to fetch contacts', err);
      }
    };
    fetchContacts();
  }, [getToken, socket]);

  useEffect(() => {
    if (activeContact?.isGroup && activeContact.members) {
      const fetchMembersInfo = async () => {
        try {
          const token = await getToken();
          const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/users`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          const info = res.data.filter(u => activeContact.members.includes(u.clerkId));
          setActiveContact(prev => ({ ...prev, membersInfo: info }));
        } catch (err) {
          console.error('Failed to fetch members info', err);
        }
      };
      fetchMembersInfo();
    }
  }, [activeContact?.id, getToken]);

  useEffect(() => {
    if (!activeContact) return;

    const fetchMessages = async () => {
      try {
        const token = await getToken();
        let endpoint = activeContact.isGroup 
          ? `/api/messages/group/${activeContact.id}`
          : `/api/messages/${activeContact.id}`;
          
        const res = await axios.get(`${import.meta.env.VITE_API_URL}${endpoint}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setMessages(res.data);
      } catch (err) {
        console.error('Failed to fetch messages', err);
      }
    };
    fetchMessages();

    if (activeContact?.isGroup) {
      setTasks(activeContact.tasks || []);
      setSharedCode(activeContact.sharedCode || '// Start collaborating on code here!\n');
    }
  }, [activeContact, getToken]);

  useEffect(() => {
    if (!socket) return;

    socket.on('receive_message', (msg) => {
      // Check if message belongs to active contact
      if (
        (activeContact && activeContact.isGroup && msg.groupId === activeContact.id) ||
        (activeContact && !activeContact.isGroup && (msg.senderId === activeContact.id || msg.receiverId === activeContact.id))
      ) {
        setMessages((prev) => [...prev, msg]);
      } else {
        // Increase unread count for that contact
        setContacts(prev => prev.map(c => {
          if (c.isGroup && c.id === msg.groupId) return { ...c, unread: c.unread + 1 };
          if (!c.isGroup && c.id === msg.senderId) return { ...c, unread: c.unread + 1 };
          return c;
        }));
      }
    });

    socket.on('video_call_offer', (data) => {
      // data includes: callerId (socket.id), offer, receiverId, senderId (clerkId)
      setIncomingCallOffer(data);
    });

    socket.on('join_meeting_request', (data) => {
      setJoinRequests(prev => [...prev, data]);
    });

    socket.on('meeting_admission_response', (data) => {
      if (data.accepted) {
        setIsWaitingInLobby(false);
        setPreJoinMeeting(null);
        // When admitted, open call as if we are starting a meeting call
        setActiveCall({
          isIncoming: false,
          targetId: data.meetingId,
          type: 'video',
          isMeetingCall: true,
          isAdmin: false,
          meetingId: data.meetingId,
          groupId: activeContact?.id
        });
      } else {
        setIsWaitingInLobby(false);
        alert('Host denied your join request.');
      }
    });

    // When the other party ends the call, close our overlay too
    socket.on('call_ended', () => {
      setActiveCall(null);
    });

    // When admin closes the meeting, kick everyone out
    socket.on('meeting_closed', () => {
      setActiveCall(null);
      setPreJoinMeeting(null);
    });
    socket.on('code_updated', ({ code, senderId }) => {
      if (senderId !== userId) {
        setSharedCode(code);
        setActiveContact(prev => prev?.isGroup ? { ...prev, sharedCode: code } : prev);
      }
    });

    socket.on('roadmap_updated', (updatedTasks) => {
      setTasks(updatedTasks);
      setActiveContact(prev => prev?.isGroup ? { ...prev, tasks: updatedTasks } : prev);
      setContacts(prev => prev.map(c => 
        c.isGroup && c.id === activeContact?.id ? { ...c, tasks: updatedTasks } : c
      ));
    });

    return () => {
      socket.off('receive_message');
      socket.off('video_call_offer');
      socket.off('join_meeting_request');
      socket.off('meeting_admission_response');
      socket.off('call_ended');
      socket.off('meeting_closed');
      socket.off('code_updated');
      socket.off('roadmap_updated');
    };
  }, [socket, activeContact, userId]);

  const [uploadingFile, setUploadingFile] = useState(false);

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    setUploadingFile(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/upload`, formData);
      setAttachment({ name: res.data.name, url: res.data.url, mimeType: res.data.mimeType });
    } catch (err) {
      console.error('Upload failed:', err);
      alert('File upload failed. Please try again.');
    } finally {
      setUploadingFile(false);
    }
  };

  useEffect(() => {
    if (showLeaderModal && activeContact?.isGroup) {
      const fetchGroupMembers = async () => {
        try {
          const token = await getToken();
          const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/users`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          // Filter users that are in the group
          const members = res.data.filter(u => activeContact.members.includes(u.clerkId));
          setGroupMembers(members);
        } catch (err) {
          console.error('Failed to fetch group members', err);
        }
      };
      fetchGroupMembers();
    }
  }, [showLeaderModal, activeContact, getToken]);

  const handleUpdateLeader = async (newLeader) => {
    setLoadingLeaderChange(true);
    try {
      const token = await getToken();
      await axios.put(`${import.meta.env.VITE_API_URL}/api/projects/groups/${activeContact.id}/leader`, 
        { newLeaderId: newLeader.clerkId, newLeaderName: newLeader.name },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      
      setToast(`Team leader changed to ${newLeader.name}`);
      setTimeout(() => setToast(null), 3000);
      
      // Update local state
      setActiveContact(prev => ({ ...prev, adminName: newLeader.name, teamLeaderId: newLeader.clerkId, role: `Leader: ${newLeader.name}` }));
      setContacts(prev => prev.map(c => c.id === activeContact.id ? { ...c, adminName: newLeader.name, teamLeaderId: newLeader.clerkId, role: `Leader: ${newLeader.name}` } : c));
      
      setShowLeaderModal(false);
    } catch (err) {
      console.error('Failed to update leader', err);
      setToast('Failed to update leader');
      setTimeout(() => setToast(null), 3000);
    } finally {
      setLoadingLeaderChange(false);
    }
  };

  const handleSendMessage = async (e) => {
    if ((!inputValue.trim() && !attachment) || !activeContact) return;
    
    const token = await getToken();
    // Encode attachment as a parseable tag: [FILE:name|url|mimeType]
    const content = attachment
      ? (inputValue.trim()
          ? `${inputValue}\n[FILE:${attachment.name}|${attachment.url}|${attachment.mimeType || 'application/octet-stream'}]`
          : `[FILE:${attachment.name}|${attachment.url}|${attachment.mimeType || 'application/octet-stream'}]`)
      : inputValue;

    const messagePayload = { content };
    if (activeContact.isGroup) {
      messagePayload.groupId = activeContact.id;
    } else {
      messagePayload.receiverId = activeContact.id;
    }

    try {
      const res = await axios.post(`${import.meta.env.VITE_API_URL}/api/messages`, messagePayload, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      const savedMsg = res.data;
      setMessages(prev => [...prev, savedMsg]);
      setInputValue('');
      setAttachment(null);
      setShowEmojiPicker(false);

      socket?.emit('send_message', {
        senderId: userId,
        receiverId: activeContact.isGroup ? null : activeContact.id,
        groupId: activeContact.isGroup ? activeContact.id : null,
        content,
        messageObj: savedMsg
      });
    } catch (err) {
      console.error('Failed to send message', err);
    }
  };

  // Parse message content and render FILE attachments as clickable links
  const renderMessageContent = (content) => {
    if (!content) return null;
    const fileRegex = /\[FILE:([^|]+)\|([^|]+)\|([^\]]+)\]/g;
    const parts = [];
    let lastIdx = 0;
    let match;
    while ((match = fileRegex.exec(content)) !== null) {
      const [full, name, url, mimeType] = match;
      if (match.index > lastIdx) {
        parts.push(<span key={lastIdx}>{content.slice(lastIdx, match.index)}</span>);
      }
      const isImage = mimeType?.startsWith('image/');
      parts.push(
        <div key={match.index} className="mt-2">
          {isImage ? (
            <a href={url} target="_blank" rel="noreferrer">
              <img src={url} alt={name} className="max-w-[200px] rounded-lg border border-white/10 hover:opacity-90 transition-opacity cursor-pointer" />
            </a>
          ) : (
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              download={name}
              className="flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/10 rounded-lg px-3 py-2 transition-colors"
            >
              <span className="text-lg">📎</span>
              <span className="text-sm text-[#e9edef] truncate max-w-[150px]">{name}</span>
              <span className="text-xs text-[#8696a0] shrink-0">Open</span>
            </a>
          )}
        </div>
      );
      lastIdx = match.index + full.length;
    }
    if (lastIdx < content.length) {
      parts.push(<span key={lastIdx}>{content.slice(lastIdx)}</span>);
    }
    return parts.length > 0 ? parts : content;
  };

  const startVideoCall = () => {
    if (!activeContact) return;
    setActiveCall({
      isIncoming: false,
      targetId: activeContact.id,
      type: 'video',
      callerClerkId: userId
    });
  };

  const acceptIncomingCall = () => {
    setActiveCall({
      isIncoming: true,
      callerId: incomingCallOffer.callerId, // socket.id of caller
      offer: incomingCallOffer.offer,
      type: incomingCallOffer.type || 'video'
    });
    setIncomingCallOffer(null);
  };

  const handleJoinMeeting = (meetingData) => {
    setPreJoinMeeting(meetingData);
    setIsWaitingInLobby(false);
  };

  const submitJoinRequest = () => {
    if (preJoinMeeting.schedulerId === userId) {
      // Host joins immediately — meeting call
      setPreJoinMeeting(null);
      setActiveCall({
        isIncoming: false,
        targetId: preJoinMeeting.meetingId,
        type: 'video',
        isMeetingCall: true,
        isAdmin: true,
        meetingId: preJoinMeeting.meetingId,
        groupId: activeContact?.id
      });
    } else {
      setIsWaitingInLobby(true);
      socket.emit('request_join_meeting', {
        meetingId: preJoinMeeting.meetingId,
        hostId: preJoinMeeting.schedulerId,
        guestId: userId,
        guestName: contacts.find(c => c.id === userId)?.name || 'A Teammate'
      });
    }
  };

  const respondToJoinRequest = (req, accepted) => {
    socket.emit('meeting_admission_response', {
      guestId: req.guestId,
      meetingId: req.meetingId,
      accepted
    });
    setJoinRequests(prev => prev.filter(r => r.guestId !== req.guestId));
  };

  const handleDeleteChat = async () => {
    const target = contactToDelete || activeContact;
    if (!target) return;
    setDeletingChat(true);
    console.log('Deleting chat for target:', target.id, 'isGroup:', target.isGroup);
    try {
      const token = await getToken();
      await axios.delete(`${import.meta.env.VITE_API_URL}/api/messages/${target.id}?isGroup=${target.isGroup}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (activeContact?.id === target.id) {
        setMessages([]);
        setActiveContact(null);
      }
      
      // Remove from sidebar immediately
      setContacts(prev => prev.filter(c => c.id !== target.id));
      
      setShowDeleteModal(false);
      setContactToDelete(null);
      setShowOptions(false);
      
      setToast('Conversation deleted successfully.');
      setTimeout(() => setToast(null), 3000);
    } catch (err) {
      console.error('Failed to delete chat:', err);
      setToast('Failed to delete chat: ' + (err.response?.data?.error || err.message));
      setTimeout(() => setToast(null), 3000);
    } finally {
      setDeletingChat(false);
    }
  };

  return (
    <div className="flex h-[calc(100vh-80px)] overflow-hidden bg-[var(--color-bg-dark)]">
      
      {activeCall && (
        <VideoCallOverlay
          isIncoming={activeCall.isIncoming}
          callerId={activeCall.callerId}
          offer={activeCall.offer}
          targetId={activeCall.targetId}
          type={activeCall.type || 'video'}
          isMeetingCall={activeCall.isMeetingCall || false}
          isAdmin={activeCall.isAdmin || false}
          meetingId={activeCall.meetingId}
          groupId={activeCall.groupId}
          onEndCall={() => setActiveCall(null)}
        />
      )}

      {incomingCallOffer && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-[300] bg-[var(--color-bg-card)] border border-[var(--color-brand-cyan)]/50 rounded-2xl px-5 py-4 shadow-2xl flex items-center gap-4 backdrop-blur-xl" style={{animation: 'pulse 1s infinite'}}>
          <div className="w-14 h-14 rounded-full bg-[var(--color-brand-cyan)]/10 border-2 border-[var(--color-brand-cyan)]/50 flex items-center justify-center animate-bounce">
            <Video className="w-7 h-7 text-[var(--color-brand-cyan)]" />
          </div>
          <div>
            <h3 className="text-white font-bold text-base">Incoming Video Call</h3>
            <p className="text-sm text-[var(--color-text-muted)]">{contacts.find(c => c.id === incomingCallOffer.senderId)?.name || 'Someone'} is calling you</p>
          </div>
          <div className="flex items-center gap-2 ml-4">
            <button
              onClick={acceptIncomingCall}
              className="px-4 py-2 bg-[var(--color-brand-cyan)] hover:bg-[var(--color-brand-cyan)]/90 text-[#111b21] font-bold rounded-xl transition-colors"
            >Accept</button>
            <button
              onClick={() => setIncomingCallOffer(null)}
              className="px-4 py-2 bg-red-500 hover:bg-red-600 text-white font-bold rounded-xl transition-colors"
            >Decline</button>
          </div>
        </div>
      )}

      <div className="w-[350px] flex-shrink-0 border-r border-white/5 bg-[var(--color-bg-dark)] flex flex-col relative z-10">
        <div className="p-6 bg-[var(--color-bg-card)]/50 backdrop-blur-md border-b border-white/5 flex items-center justify-between">
          <h2 className="text-2xl font-heading font-bold text-white tracking-tight">Messages</h2>
          <button 
            onClick={async () => {
              setShowAddChatModal(true);
              try {
                const token = await getToken();
                const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/users`, {
                  headers: { Authorization: `Bearer ${token}` }
                });
                setAllUsers(res.data.filter(u => u.clerkId !== userId));
              } catch (err) { console.error(err); }
            }}
            className="w-10 h-10 rounded-xl flex items-center justify-center bg-[var(--color-brand-cyan)]/10 hover:bg-[var(--color-brand-cyan)]/20 transition-all text-[var(--color-brand-cyan)] active:scale-90 border border-[var(--color-brand-cyan)]/20"
          >
            <Plus className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-4 bg-[var(--color-bg-dark)]">
          <div className="relative group">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-muted)] group-focus-within:text-[var(--color-brand-cyan)] transition-colors" />
            <input
              type="text"
              value={searchSidebarQuery}
              onChange={(e) => setSearchSidebarQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full bg-[var(--color-bg-card)]/50 border border-white/5 rounded-xl py-2.5 pl-11 pr-4 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/30 transition-all text-white placeholder:text-[var(--color-text-muted)]"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {contacts
            .filter(c => c.name?.toLowerCase().includes(searchSidebarQuery.toLowerCase()))
            .map((contact) => (
            <div
              key={contact.id}
              onClick={() => {
                setActiveContact(contact);
                if (contact.unread > 0 && setUnreadMessages) {
                  setUnreadMessages(prev => Math.max(0, prev - contact.unread));
                }
                setContacts(prev => prev.map(c => c.id === contact.id ? { ...c, unread: 0 } : c));
              }}
              className={clsx(
                "mx-2 mb-1 rounded-2xl flex items-center gap-4 px-4 py-4 text-left transition-all duration-300 relative border border-transparent group cursor-pointer",
                activeContact?.id === contact.id 
                  ? "bg-gradient-to-r from-[var(--color-brand-cyan)]/10 to-[var(--color-brand-purple)]/5 border-white/10 shadow-lg shadow-black/20" 
                  : "hover:bg-white/5"
              )}
            >
              <div className="relative">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-bold shadow-inner ${contact.color}`}>
                  {contact.isGroup ? <Users className="w-7 h-7" /> : <span className="text-lg">{contact.avatar}</span>}
                </div>
                {contact.online && (
                  <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-green-500 border-2 border-[var(--color-bg-dark)] shadow-lg" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex justify-between items-baseline mb-0.5">
                  <h4 className="font-bold text-[15px] text-white truncate group-hover:text-[var(--color-brand-cyan)] transition-colors">{contact.name}</h4>
                  {contact.unread > 0 && (
                    <span className="text-[10px] text-[var(--color-brand-cyan)] font-bold uppercase tracking-wider">New</span>
                  )}
                </div>
                <p className="text-[12px] text-[var(--color-text-muted)] truncate font-medium">
                  {contact.role}
                </p>
              </div>
              {contact.unread > 0 && (
                <div className="w-5 h-5 rounded-lg bg-[var(--color-brand-cyan)] flex items-center justify-center text-[10px] font-black text-[#111b21] shrink-0 shadow-lg shadow-[var(--color-brand-cyan)]/20 animate-bounce">
                  {contact.unread}
                </div>
              )}
              <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                <button 
                  onClick={(e) => { e.stopPropagation(); setContactToDelete(contact); setShowDeleteModal(true); }}
                  className="p-2.5 bg-red-500/10 hover:bg-red-500 text-red-500 hover:text-white rounded-xl transition-all shadow-lg"
                  title="Delete Conversation"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {contacts.length === 0 && (
            <div className="px-10 py-20 text-center">
              <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
                <Smile className="w-8 h-8 text-[var(--color-text-muted)] opacity-20" />
              </div>
              <p className="text-sm text-[var(--color-text-muted)]">No contacts available.</p>
            </div>
          )}
        </div>
      </div>

      {activeContact ? (
        <div className="flex-1 flex flex-col bg-[var(--color-bg-dark)] relative overflow-hidden">
          {/* Background decoration */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(0,229,255,0.03),transparent_70%)] pointer-events-none" />
          
          {/* Main Chat Header */}
          <div className="h-20 px-6 flex items-center justify-between bg-[var(--color-bg-card)]/30 backdrop-blur-xl border-b border-white/5 z-10">
            <div className="flex items-center gap-4 cursor-pointer group" onClick={() => setShowInfoPanel(!showInfoPanel)}>
              <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold shadow-lg transition-transform group-hover:scale-105 ${activeContact.color}`}>
                {activeContact.isGroup ? <Users className="w-6 h-6" /> : activeContact.avatar}
              </div>
              <div>
                <h3 className="font-bold text-[16px] text-white flex items-center gap-2">
                  {activeContact.name}
                  {activeContact.online && <span className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" />}
                </h3>
                <p className="text-[12px] text-[var(--color-text-muted)] truncate max-w-md">{activeContact.role}</p>
              </div>
            </div>

            <div className="flex items-center gap-3 text-[var(--color-text-muted)]">
              <button 
                onClick={startVideoCall}
                className="w-11 h-11 rounded-xl flex items-center justify-center hover:bg-[var(--color-brand-cyan)]/10 hover:text-[var(--color-brand-cyan)] transition-all border border-transparent hover:border-[var(--color-brand-cyan)]/20 shadow-sm active:scale-95"
                title="Video Call"
              >
                <Video className="w-5.5 h-5.5" />
              </button>
              <button 
                onClick={startAudioCall}
                className="w-11 h-11 rounded-xl flex items-center justify-center hover:bg-[var(--color-brand-cyan)]/10 hover:text-[var(--color-brand-cyan)] transition-all border border-transparent hover:border-[var(--color-brand-cyan)]/20 shadow-sm active:scale-95"
                title="Voice Call"
              >
                <Phone className="w-5.5 h-5.5" />
              </button>
              <div className="w-px h-8 bg-white/10 mx-1"></div>
              <div className="relative">
                <button 
                  onClick={() => setShowOptions(!showOptions)}
                  className={clsx(
                    "w-11 h-11 rounded-xl flex items-center justify-center transition-all border border-transparent",
                    showOptions ? "bg-white/10 text-white border-white/20" : "hover:bg-white/5 text-[var(--color-text-muted)] active:scale-95"
                  )}
                >
                  <MoreVertical className="w-5.5 h-5.5" />
                </button>
                
                {showOptions && (
                  <div className="absolute right-0 top-14 w-52 bg-[var(--color-bg-card)] border border-white/10 rounded-2xl shadow-2xl py-2 z-[100] animate-in fade-in zoom-in-95 duration-200 backdrop-blur-2xl">
                    <button 
                      onClick={() => { setShowInfoPanel(true); setShowOptions(false); }}
                      className="w-full text-left px-4 py-2.5 text-sm text-white hover:bg-[var(--color-brand-cyan)]/10 hover:text-[var(--color-brand-cyan)] transition-colors flex items-center gap-3 font-medium"
                    >
                      <Users className="w-4 h-4 opacity-70" /> View Info
                    </button>
                    {activeContact.isGroup && activeContact.adminId === userId && (
                      <button 
                        onClick={() => { setShowLeaderModal(true); setShowOptions(false); }}
                        className="w-full text-left px-4 py-2.5 text-sm text-[var(--color-brand-cyan)] hover:bg-[var(--color-brand-cyan)]/10 transition-colors flex items-center gap-3 font-medium"
                      >
                        <Crown className="w-4 h-4" /> Manage Leader
                      </button>
                    )}
                    <div className="h-px bg-white/5 my-1" />
                    <button 
                      onClick={() => { setShowDeleteModal(true); setShowOptions(false); }}
                      disabled={deletingChat}
                      className="w-full text-left px-4 py-2.5 text-sm text-red-400 hover:bg-red-500/10 transition-colors flex items-center gap-3 font-medium disabled:opacity-50"
                    >
                      <Trash2 className="w-4 h-4 opacity-70" />
                      {deletingChat ? 'Deleting...' : 'Delete conversation'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {activeContact.isGroup && (
            <div className="flex items-center gap-1 bg-[#131826] px-6 py-2 border-b border-white/5 z-10">
              {[
                { id: 'chat', label: 'Chat', icon: Smile },
                { id: 'roadmap', label: 'Roadmap', icon: ListTodo },
                { id: 'code', label: 'Code', icon: Code }
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={clsx(
                    "px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2",
                    activeTab === t.id ? "bg-[var(--color-brand-cyan)]/10 text-[var(--color-brand-cyan)] border border-[var(--color-brand-cyan)]/20" : "text-[var(--color-text-muted)] hover:text-white border border-transparent"
                  )}
                >
                  <t.icon className="w-4 h-4" />
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {activeTab === 'chat' ? (
            <>
              {/* Messages Flow */}
          <div className="flex-1 overflow-y-auto px-8 py-6 space-y-4 flex flex-col custom-scrollbar scroll-smooth">
            {messages.map(msg => {
              const isMine = msg.senderId === userId;
              
              let isMeeting = false;
              let meetingData = null;
              try {
                const parsed = JSON.parse(msg.content);
                if (parsed.isMeeting) {
                  isMeeting = true;
                  meetingData = parsed;
                }
              } catch(e) {}

              return (
                <div key={msg._id} className={clsx("max-w-[75%] flex flex-col animate-in fade-in slide-in-from-bottom-2 duration-300", isMine ? "self-end items-end" : "self-start items-start")}>
                  <div className={clsx(
                    "px-4 py-3 rounded-2xl text-[14.5px] leading-relaxed shadow-xl relative group transition-all",
                    isMine 
                      ? "bg-gradient-to-br from-[var(--color-brand-cyan)] to-[var(--color-brand-purple)] text-[#0a0e17] font-medium shadow-[var(--color-brand-cyan)]/10" 
                      : "bg-[var(--color-bg-card)] text-white border border-white/5"
                  )} style={{ borderBottomRightRadius: isMine ? '0.2rem' : '1rem', borderBottomLeftRadius: isMine ? '1rem' : '0.2rem' }}>
                    
                    {activeContact.isGroup && !isMine && (
                      <div className="text-[11px] font-black text-[var(--color-brand-cyan)] mb-1 uppercase tracking-wider opacity-90">
                        {msg.senderId.substring(msg.senderId.length - 6)}
                      </div>
                    )}

                    {isMeeting ? (
                      <div className="p-4 bg-black/20 rounded-xl mb-2 min-w-[240px] border border-white/10 backdrop-blur-md">
                        <h4 className="font-bold text-white flex items-center gap-3 mb-2">
                          <div className="w-8 h-8 rounded-lg bg-[var(--color-brand-cyan)]/20 flex items-center justify-center">
                            <Calendar className="w-4 h-4 text-[var(--color-brand-cyan)]" />
                          </div>
                          {meetingData.title}
                        </h4>
                        <p className="text-[11px] text-white/60 mb-4 bg-black/10 px-2.5 py-1.5 rounded-lg border border-white/5">
                          {new Date(meetingData.date).toLocaleString([], { weekday: 'short', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                        <button onClick={() => handleJoinMeeting(meetingData)} className="w-full py-2.5 bg-white text-black font-black rounded-xl text-xs hover:bg-[var(--color-brand-cyan)] transition-all active:scale-95 shadow-lg">
                          JOIN SESSION
                        </button>
                      </div>
                    ) : (
                      <div className="whitespace-pre-wrap">{renderMessageContent(msg.content)}</div>
                    )}

                    <div className={clsx(
                      "flex items-center gap-1.5 mt-2 text-[10px] font-bold tracking-tight opacity-70",
                      isMine ? "justify-end text-black/60" : "justify-start text-white/40"
                    )}>
                      <span>{new Date(msg.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                      {isMine && <CheckCheck className="w-3.5 h-3.5 ml-0.5" />}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Input Area */}
          <div className="p-5 bg-[var(--color-bg-card)]/40 backdrop-blur-2xl z-10 border-t border-white/5">
            {/* Attachment Preview */}
            {attachment && (
              <div className="flex items-center gap-4 bg-[var(--color-bg-dark)] rounded-2xl px-5 py-3 border border-[var(--color-brand-cyan)]/20 mb-4 animate-in slide-in-from-bottom-2">
                <div className="w-10 h-10 rounded-xl bg-[var(--color-brand-cyan)]/10 flex items-center justify-center text-[var(--color-brand-cyan)]">
                  <Paperclip className="w-5 h-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-white font-bold truncate">{attachment.name}</p>
                  <p className="text-[10px] text-[var(--color-text-muted)] font-medium">Ready to send</p>
                </div>
                <button onClick={() => setAttachment(null)} className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 hover:bg-red-500/20 hover:text-red-500 transition-all">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-3 relative">
              {/* Emoji Picker Popup */}
              {showEmojiPicker && (
                <div className="absolute bottom-16 left-0 z-50 bg-[var(--color-bg-card)] border border-white/10 rounded-2xl shadow-2xl p-4 w-72 backdrop-blur-2xl animate-in fade-in slide-in-from-bottom-4">
                  <div className="flex flex-wrap gap-2">
                    {EMOJIS.map(emoji => (
                      <button
                        key={emoji}
                        onClick={() => { setInputValue(v => v + emoji); }}
                        className="text-2xl hover:scale-125 transition-transform p-1.5 rounded-xl hover:bg-white/10 active:scale-95"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowEmojiPicker(v => !v)}
                  className={clsx(
                    "w-11 h-11 rounded-xl flex items-center justify-center transition-all",
                    showEmojiPicker ? "bg-[var(--color-brand-cyan)]/10 text-[var(--color-brand-cyan)]" : "text-[var(--color-text-muted)] hover:bg-white/5 hover:text-white"
                  )}
                  title="Emojis"
                >
                  <Smile className="w-6 h-6" />
                </button>
                <input
                  type="file"
                  id="chat-file-input"
                  className="hidden"
                  onChange={handleFileSelect}
                />
                <button
                  onClick={() => document.getElementById('chat-file-input').click()}
                  disabled={uploadingFile}
                  className={clsx(
                    "w-11 h-11 rounded-xl flex items-center justify-center transition-all text-[var(--color-text-muted)] hover:bg-white/5 hover:text-white",
                    uploadingFile && "animate-pulse"
                  )}
                  title="Attach file"
                >
                  <Paperclip className="w-6 h-6" />
                </button>
                <button 
                  onClick={() => setShowMeetingModal(true)}
                  className="w-11 h-11 rounded-xl flex items-center justify-center transition-all text-[var(--color-text-muted)] hover:bg-[var(--color-brand-cyan)]/10 hover:text-[var(--color-brand-cyan)]"
                  title="Schedule Meeting"
                >
                  <Calendar className="w-6 h-6" />
                </button>
              </div>
              
              <div className="flex-1 bg-[var(--color-bg-dark)]/50 border border-white/5 rounded-2xl flex items-center shadow-inner group focus-within:border-[var(--color-brand-cyan)]/30 transition-all">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSendMessage(); } }}
                  placeholder={attachment ? `Send with ${attachment.name}` : "Write a message..."}
                  className="w-full bg-transparent border-none focus:outline-none py-3.5 px-5 text-[15px] text-white placeholder:text-[var(--color-text-muted)] font-medium"
                />
              </div>
              
              <button 
                onClick={handleSendMessage}
                disabled={!inputValue.trim() && !attachment}
                className={clsx(
                  "w-13 h-13 rounded-2xl flex items-center justify-center transition-all shadow-xl active:scale-95",
                  (inputValue.trim() || attachment)
                    ? "bg-gradient-to-br from-[var(--color-brand-cyan)] to-[var(--color-brand-purple)] text-[#0a0e17] shadow-[var(--color-brand-cyan)]/20"
                    : "bg-white/5 text-white/20 cursor-not-allowed border border-white/5"
                )}
              >
                <Send className="w-6 h-6 ml-1" />
              </button>
            </div>
            </div>
          </>
          ) : activeTab === 'roadmap' ? (
            <div className="flex-1 overflow-y-auto p-8 custom-scrollbar relative z-10">
              <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-black tracking-tight text-white mb-1">Project Roadmap</h2>
                    <p className="text-sm text-[var(--color-text-muted)] font-medium italic">Track progress and milestones together.</p>
                  </div>
                  <button 
                    onClick={() => setIsAddingTask(true)}
                    className="px-4 py-2 bg-[var(--color-brand-cyan)] text-[#0a0e17] rounded-xl text-xs font-bold hover:shadow-[0_0_15px_rgba(0,229,255,0.3)] transition-all flex items-center gap-2"
                  >
                    <PlusCircle className="w-4 h-4" /> Add Milestone
                  </button>
                </div>

                {isAddingTask && (
                  <div className="mb-8 p-6 bg-[#131826] border border-[var(--color-brand-cyan)]/30 rounded-2xl animate-in slide-in-from-top-4 duration-300 shadow-2xl">
                    <h4 className="text-sm font-bold mb-4">New Milestone</h4>
                    <div className="flex gap-4">
                      <input 
                        type="text" 
                        value={newTaskTitle}
                        onChange={(e) => setNewTaskTitle(e.target.value)}
                        placeholder="What needs to be done?"
                        className="flex-1 bg-[#0a0e17] border border-white/10 rounded-xl px-4 py-2 text-sm focus:outline-none focus:border-[var(--color-brand-cyan)]/50 transition-colors"
                      />
                      <button 
                        onClick={async () => {
                          if (!newTaskTitle) return;
                          try {
                            const token = await getToken();
                            await axios.post(`${import.meta.env.VITE_API_URL}/api/groups/${activeContact.id}/tasks`, { title: newTaskTitle, priority: 'MEDIUM' }, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            setNewTaskTitle('');
                            setIsAddingTask(false);
                          } catch (err) { console.error(err); }
                        }}
                        className="px-6 py-2 bg-[var(--color-brand-cyan)] text-[#0a0e17] rounded-xl text-xs font-bold"
                      >Add</button>
                      <button onClick={() => setIsAddingTask(false)} className="text-xs font-bold text-[var(--color-text-muted)] hover:text-white">Cancel</button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {['TODO', 'IN_PROGRESS', 'DONE'].map(status => (
                    <div key={status} className="flex flex-col gap-4">
                      <div className="flex items-center gap-3 px-2">
                        <div className={clsx(
                          "w-2.5 h-2.5 rounded-full",
                          status === 'TODO' ? "bg-orange-500" : status === 'IN_PROGRESS' ? "bg-blue-500" : "bg-green-500"
                        )} />
                        <h3 className="text-xs font-black uppercase tracking-widest text-[var(--color-text-muted)]">
                          {status.replace('_', ' ')} ({tasks.filter(t => t.status === status).length})
                        </h3>
                      </div>
                      <div className="bg-white/5 rounded-2xl p-4 min-h-[300px] border border-white/5 space-y-3">
                        {tasks.filter(t => t.status === status).map(task => (
                          <div key={task._id} className="bg-[#131826] border border-white/5 p-4 rounded-xl shadow-sm hover:border-[var(--color-brand-cyan)]/30 transition-all group">
                            <p className="text-sm font-bold text-white mb-4 leading-relaxed">{task.title}</p>
                            <div className="flex items-center justify-between">
                              <select 
                                value={task.status}
                                onChange={async (e) => {
                                  const newStatus = e.target.value;
                                  // Optimistic local update
                                  setTasks(prev => prev.map(t => t._id === task._id ? { ...t, status: newStatus } : t));
                                  try {
                                    const token = await getToken();
                                    await axios.put(`${import.meta.env.VITE_API_URL}/api/groups/${activeContact.id}/tasks/status`, { taskId: task._id, status: newStatus }, {
                                      headers: { Authorization: `Bearer ${token}` }
                                    });
                                  } catch (err) { 
                                    console.error(err);
                                    // Rollback on error if needed
                                  }
                                }}
                                className="bg-[#0a0e17] text-[10px] font-bold px-2 py-1 rounded-md border border-white/10 text-[var(--color-text-muted)] focus:outline-none"
                              >
                                <option value="TODO">TODO</option>
                                <option value="IN_PROGRESS">PROGRESS</option>
                                <option value="DONE">DONE</option>
                              </select>
                              <button 
                                onClick={async () => {
                                  try {
                                    const token = await getToken();
                                    await axios.delete(`${import.meta.env.VITE_API_URL}/api/groups/${activeContact.id}/tasks/${task._id}`, {
                                      headers: { Authorization: `Bearer ${token}` }
                                    });
                                  } catch (err) { console.error(err); }
                                }}
                                className="opacity-0 group-hover:opacity-100 p-1 text-red-500 hover:bg-red-500/10 rounded transition-all"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col p-8 overflow-hidden relative z-10">
              <div className="max-w-5xl mx-auto w-full h-full flex flex-col bg-[#131826] rounded-3xl border border-white/5 overflow-hidden shadow-2xl relative">
                <div className="flex items-center justify-between px-6 py-4 bg-[#0a0e17]/50 border-b border-white/5">
                  <div className="flex items-center gap-3">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-500/50" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                      <div className="w-3 h-3 rounded-full bg-green-500/50" />
                    </div>
                    <span className="text-[10px] font-bold text-[var(--color-text-muted)] uppercase tracking-widest ml-4">Shared Code Scratchpad</span>
                  </div>
                  <div className="flex items-center gap-3">
                    {isSavingCode && <Loader2 className="w-3.5 h-3.5 text-[var(--color-brand-cyan)] animate-spin" />}
                    <input 
                      type="file" 
                      id="scratchpad-import" 
                      className="hidden" 
                      onChange={(e) => {
                        const file = e.target.files[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (re) => {
                            const text = re.target.result;
                            setSharedCode(text);
                            if (socket) socket.emit('code_change', { groupId: activeContact.id, code: text });
                          };
                          reader.readAsText(file);
                        }
                      }}
                    />
                    <button 
                      onClick={() => document.getElementById('scratchpad-import').click()}
                      className="px-3 py-1 bg-white/5 hover:bg-white/10 rounded-lg text-[10px] font-bold text-[var(--color-brand-cyan)] border border-[var(--color-brand-cyan)]/20 transition-all flex items-center gap-2"
                    >
                      <Plus className="w-3 h-3" /> Import File
                    </button>
                    <span className="text-[10px] font-medium text-[var(--color-text-muted)]">Real-time sync active</span>
                  </div>
                </div>
                <textarea 
                  value={sharedCode}
                  onChange={async (e) => {
                    const newCode = e.target.value;
                    setSharedCode(newCode);
                    setIsSavingCode(true);
                    
                    // Emit socket immediately for real-time feel
                    if (socket) {
                      socket.emit('code_change', { groupId: activeContact.id, code: newCode });
                    }

                    // Debounced save to DB
                    clearTimeout(window.codeTimer);
                    window.codeTimer = setTimeout(async () => {
                      try {
                        const token = await getToken();
                        await axios.put(`${import.meta.env.VITE_API_URL}/api/groups/${activeContact.id}/code`, { code: newCode }, {
                          headers: { Authorization: `Bearer ${token}` }
                        });
                      } catch (err) { console.error(err); }
                      finally { setIsSavingCode(false); }
                    }, 1000);
                  }}
                  className="flex-1 w-full bg-transparent p-8 text-sm font-mono text-[var(--color-brand-cyan)] focus:outline-none resize-none custom-scrollbar leading-relaxed"
                  spellCheck={false}
                />
              </div>
            </div>
          )}

          {/* Contact / Group Info Sidebar */}
          {showInfoPanel && (
            <div className="absolute right-0 top-0 bottom-0 w-[350px] bg-[#111b21] border-l border-white/5 shadow-2xl z-[100] flex flex-col transform transition-transform duration-300">
              <div className="h-16 px-6 flex items-center gap-4 bg-[#202c33] border-b border-white/5 shrink-0">
                <button onClick={() => setShowInfoPanel(false)} className="text-[#aebac1] hover:text-white">
                  <X className="w-6 h-6" />
                </button>
                <h3 className="text-[#e9edef] font-semibold">Contact info</h3>
              </div>
              
              <div className="flex-1 overflow-y-auto">
                <div className="py-8 flex flex-col items-center bg-[#111b21]">
                  <div className={`w-40 h-40 rounded-full flex items-center justify-center text-4xl text-white font-bold mb-4 ${activeContact.color}`}>
                    {activeContact.isGroup ? <Users className="w-20 h-20" /> : activeContact.avatar}
                  </div>
                  <h2 className="text-2xl font-bold text-[#e9edef] mb-1">{activeContact.name}</h2>
                  <p className="text-[#8696a0]">{activeContact.role}</p>
                  
                  {/* Group Bio Details */}
                  {activeContact.isGroup && (
                    <div className="w-full px-6 mt-6">
                      <h4 className="text-[var(--color-brand-cyan)] text-xs font-bold mb-2 uppercase tracking-widest">Group Description</h4>
                      <p className="text-[#e9edef] text-sm mb-4 leading-relaxed bg-[#202c33] p-4 rounded-xl border border-white/5 italic">
                        {activeContact.description || `Professional collaboration space for the ${activeContact.name} team. Build the future together.`}
                      </p>
                    </div>
                  )}
                </div>

                <div className="h-1 bg-[#0b141a]"></div>

                {activeContact.isGroup && (
                  <div className="bg-[#111b21] p-5">
                    <h3 className="text-[var(--color-brand-cyan)] text-xs font-bold mb-4 uppercase tracking-widest">Scheduled Meetings</h3>
                    <div className="space-y-3">
                      {messages.filter(m => {
                        try { return JSON.parse(m.content).isMeeting; } catch(e) { return false; }
                      }).map(m => {
                        const mData = JSON.parse(m.content);
                        return (
                          <div key={m._id} className="flex items-center gap-3 p-3 bg-[#202c33] rounded-xl border border-white/5 cursor-pointer hover:border-[var(--color-brand-cyan)]/30 hover:bg-white/5 transition-all" onClick={() => handleJoinMeeting(mData)}>
                            <div className="w-10 h-10 rounded-xl bg-[var(--color-brand-cyan)]/10 flex items-center justify-center text-[var(--color-brand-cyan)]">
                              <Calendar className="w-5 h-5" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="text-[#e9edef] text-sm font-semibold truncate">{mData.title}</h4>
                              <p className="text-[#8696a0] text-[11px]">{new Date(mData.date).toLocaleDateString()} at {new Date(mData.date).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</p>
                            </div>
                          </div>
                        );
                      })}
                      {messages.filter(m => {
                        try { return JSON.parse(m.content).isMeeting; } catch(e) { return false; }
                      }).length === 0 && (
                        <p className="text-[#8696a0] text-xs px-2 italic">No meetings scheduled yet.</p>
                      )}
                    </div>
                  </div>
                )}

                <div className="h-1 bg-[#0b141a]"></div>

                {activeContact.isGroup && activeContact.membersInfo && (
                  <div className="bg-[#111b21] p-5">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-[var(--color-brand-cyan)] text-xs font-bold uppercase tracking-widest">{activeContact.membersInfo.length} participants</h3>
                    </div>
                    <div className="space-y-3">
                      {activeContact.membersInfo.map(member => {
                        const isAdmin = member.clerkId === activeContact.adminId;
                        const isLeader = member.clerkId === activeContact.teamLeaderId;
                        return (
                          <div key={member.clerkId} className="flex flex-col gap-2 p-3 bg-[#202c33]/50 rounded-xl border border-white/5 hover:bg-[#202c33] transition-all group">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-500 flex items-center justify-center text-white font-bold shrink-0 shadow-lg">
                                {member.name ? member.name.substring(0,2).toUpperCase() : 'U'}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="text-[#e9edef] text-sm font-semibold truncate">{member.name}</p>
                                  {isAdmin && <span className="text-[9px] px-1.5 py-0.5 rounded bg-[var(--color-brand-cyan)]/20 text-[var(--color-brand-cyan)] font-bold border border-[var(--color-brand-cyan)]/20 shadow-[0_0_10px_rgba(0,229,255,0.1)]">ADMIN</span>}
                                </div>
                                <p className="text-[#8696a0] text-[11px] truncate">{member.bio || 'Developer'}</p>
                              </div>
                            </div>
                            
                            {activeContact.adminId === userId && !isLeader && (
                              <button 
                                onClick={() => handleUpdateLeader(member)}
                                className="mt-1 w-full py-1.5 rounded-lg bg-[var(--color-brand-cyan)]/5 hover:bg-[var(--color-brand-cyan)]/20 text-[var(--color-brand-cyan)] text-[10px] font-bold transition-all border border-[var(--color-brand-cyan)]/10 opacity-0 group-hover:opacity-100"
                              >
                                SET AS TEAM LEADER
                              </button>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Meeting Modal */}
          {showMeetingModal && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
              <div className="bg-[#202c33] p-6 rounded-2xl w-full max-w-md shadow-2xl border border-white/10">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-xl font-bold text-white flex items-center gap-2">
                    <Calendar className="text-[#00a884] w-6 h-6" />
                    Schedule Meeting
                  </h2>
                  <button onClick={() => setShowMeetingModal(false)} className="text-[#aebac1] hover:text-white">
                    <X className="w-5 h-5" />
                  </button>
                </div>
                
                <div className="space-y-4 mb-6">
                  <div>
                    <label className="block text-sm text-[#8696a0] mb-1">Meeting Title</label>
                    <input 
                      type="text" 
                      value={meetingTitle}
                      onChange={e => setMeetingTitle(e.target.value)}
                      placeholder="e.g. Code Sync, Standup..."
                      className="w-full bg-[#111b21] rounded-lg px-4 py-3 text-white border border-transparent focus:border-[#00a884] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-sm text-[#8696a0] mb-1">Date & Time</label>
                    <input 
                      type="datetime-local" 
                      value={meetingDate}
                      onChange={e => setMeetingDate(e.target.value)}
                      className="w-full bg-[#111b21] rounded-lg px-4 py-3 text-white border border-transparent focus:border-[#00a884] focus:outline-none"
                    />
                  </div>
                </div>
                
                <div className="flex gap-3">
                  <button onClick={() => setShowMeetingModal(false)} className="flex-1 py-3 rounded-lg text-white font-medium hover:bg-white/5 transition-colors">Cancel</button>
                  <button 
                    onClick={async () => {
                      if (!meetingTitle || !meetingDate) return;
                      const msgContent = JSON.stringify({ 
                        isMeeting: true, 
                        title: meetingTitle, 
                        date: meetingDate,
                        schedulerId: userId,
                        meetingId: Date.now().toString()
                      });
                      const oldInputValue = inputValue;
                      setInputValue(msgContent);
                      setShowMeetingModal(false);
                      // Trick to send immediately:
                      setTimeout(() => {
                        const evt = new KeyboardEvent('keydown', { key: 'Enter' });
                        document.querySelector('input[placeholder="Type a message"]')?.dispatchEvent(evt);
                      }, 100);
                    }}
                    className="flex-1 bg-[#00a884] hover:bg-[#00a884]/90 text-[#111b21] font-bold py-3 rounded-lg transition-colors"
                  >
                    Send Invite
                  </button>
                </div>
              </div>
            </div>
          )}
          {/* Pre-Join Meeting Modal */}
          {preJoinMeeting && !isWaitingInLobby && (
            <div className="absolute inset-0 z-[250] bg-black/90 backdrop-blur-md flex items-center justify-center">
              <div className="bg-[#202c33] p-8 rounded-2xl max-w-xl w-full border border-white/10 shadow-2xl flex flex-col items-center">
                <h2 className="text-2xl font-bold text-white mb-2">{preJoinMeeting.title}</h2>
                <p className="text-[#8696a0] mb-8">Ready to join?</p>
                
                <div className="w-full aspect-video bg-[#111b21] rounded-xl mb-8 flex items-center justify-center relative overflow-hidden">
                  <div className="text-[#aebac1] flex flex-col items-center">
                    <Video className="w-12 h-12 mb-2 opacity-50" />
                    <span>Camera Preview</span>
                  </div>
                  
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-4 px-6 py-3 bg-black/60 rounded-full backdrop-blur-md border border-white/10">
                    <button className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white">
                      <Phone className="w-5 h-5" />
                    </button>
                    <button className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-colors text-white">
                      <Video className="w-5 h-5" />
                    </button>
                  </div>
                </div>

                <div className="flex w-full gap-4">
                  <button onClick={() => setPreJoinMeeting(null)} className="flex-1 py-3 text-[#e9edef] bg-white/5 hover:bg-white/10 rounded-lg font-bold transition-colors">Cancel</button>
                  <button onClick={submitJoinRequest} className="flex-1 py-3 text-[#111b21] bg-[#00a884] hover:bg-[#00a884]/90 rounded-lg font-bold transition-colors">
                    {preJoinMeeting.schedulerId === userId ? 'Join Meeting' : 'Ask to Join'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Lobby Waiting Screen */}
          {isWaitingInLobby && (
            <div className="absolute inset-0 z-[250] bg-black/90 backdrop-blur-md flex flex-col items-center justify-center">
              <div className="w-24 h-24 rounded-full bg-[#005c4b]/20 flex items-center justify-center mb-6 animate-pulse">
                <Calendar className="w-10 h-10 text-[#00a884]" />
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">Waiting for the host...</h2>
              <p className="text-[#8696a0] mb-8">The meeting host will let you in soon.</p>
              <button onClick={() => { setIsWaitingInLobby(false); setPreJoinMeeting(null); }} className="px-8 py-3 text-[#e9edef] bg-white/5 hover:bg-white/10 rounded-lg font-bold transition-colors">
                Leave Lobby
              </button>
            </div>
          )}

          {/* Host Join Requests Toast/Panel */}
          {joinRequests.length > 0 && (
            <div className="absolute top-20 right-6 z-[250] w-80 space-y-3">
              {joinRequests.map((req, idx) => (
                <div key={idx} className="bg-[#202c33] p-4 rounded-xl shadow-2xl border border-[var(--color-brand-cyan)]/30 flex flex-col">
                  <p className="text-[#e9edef] text-sm mb-3"><span className="font-bold">{req.guestName}</span> wants to join the meeting.</p>
                  <div className="flex gap-2">
                    <button onClick={() => respondToJoinRequest(req, false)} className="flex-1 py-2 bg-red-500/20 text-red-500 hover:bg-red-500/30 font-bold text-xs rounded-lg transition-colors">Deny</button>
                    <button onClick={() => respondToJoinRequest(req, true)} className="flex-1 py-2 bg-[#00a884] text-[#111b21] hover:bg-[#00a884]/90 font-bold text-xs rounded-lg transition-colors">Admit</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center bg-[#0b0e14]">
          <h2 className="text-2xl font-heading font-bold text-white mb-2">DevCollab Chat</h2>
          <p className="text-[var(--color-text-muted)] text-sm max-w-sm text-center">
            Select a conversation to start messaging.
          </p>
        </div>
      )}

      {/* Add Chat Modal */}
      {showAddChatModal && (
        <div className="absolute inset-0 z-[500] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-[#131826] border border-white/10 rounded-2xl p-6 max-w-md w-full shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Users className="w-6 h-6 text-[#00a884]" />
                Start New Chat
              </h2>
              <button onClick={() => setShowAddChatModal(false)} className="text-[#aebac1] hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#aebac1]" />
              <input
                type="text"
                value={searchUserQuery}
                onChange={(e) => setSearchUserQuery(e.target.value)}
                placeholder="Search by name or ID..."
                className="w-full bg-[#1e2536] border border-white/5 rounded-lg py-2.5 pl-10 pr-4 text-sm focus:outline-none focus:border-[#00a884]/50 transition-colors text-white"
              />
            </div>

            <div className="max-h-[300px] overflow-y-auto space-y-2 pr-2">
              {filteredUsers.map(user => (
                <button
                  key={user.clerkId}
                  onClick={() => {
                    const existing = contacts.find(c => c.id === user.clerkId);
                    if (existing) {
                      setActiveContact(existing);
                    } else {
                      const newContact = {
                        id: user.clerkId,
                        name: user.name || 'Unknown User',
                        role: user.bio || 'Developer',
                        avatar: user.name ? user.name.substring(0,2).toUpperCase() : 'U',
                        color: 'bg-blue-500',
                        isGroup: false,
                        unread: 0,
                        online: true
                      };
                      setContacts(prev => [newContact, ...prev]);
                      setActiveContact(newContact);
                    }
                    setShowAddChatModal(false);
                    setSearchUserQuery('');
                  }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-white/5 transition-all text-left border border-transparent hover:border-white/10 group"
                >
                  <div className="w-10 h-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold group-hover:scale-105 transition-transform">
                    {user.name ? user.name.substring(0,2).toUpperCase() : 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-white font-semibold text-sm truncate">{user.name}</p>
                    <p className="text-[#8696a0] text-xs truncate">{user.bio || 'Developer'}</p>
                  </div>
                  <Plus className="w-4 h-4 text-[#00a884] opacity-0 group-hover:opacity-100 transition-opacity" />
                </button>
              ))}
              {filteredUsers.length === 0 && (
                <div className="text-center py-10">
                  <p className="text-[var(--color-text-muted)] text-sm">No developers found matching your search.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Toast Notification */}
      {toast && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[1000] bg-[#00a884] border border-white/10 text-[#111b21] px-6 py-3 rounded-xl shadow-2xl text-sm font-bold flex items-center gap-2 animate-in slide-in-from-top-4">
          {toast}
        </div>
      )}

      {/* Manage Team Leader Modal */}
      {showLeaderModal && activeContact?.isGroup && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#131826] border border-white/10 rounded-2xl w-full max-w-md p-6 shadow-2xl relative">
            <button 
              onClick={() => setShowLeaderModal(false)}
              className="absolute top-4 right-4 text-[var(--color-text-muted)] hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="text-xl font-bold text-white mb-2">Manage Team Leader</h3>
            <p className="text-sm text-[var(--color-text-muted)] mb-6">Select a member to be the team leader of "{activeContact.name}".</p>
            
            <div className="space-y-2 max-h-[300px] overflow-y-auto mb-6 pr-2 custom-scrollbar">
              {groupMembers.map(member => (
                <button
                  key={member.clerkId}
                  onClick={() => handleUpdateLeader(member)}
                  disabled={loadingLeaderChange}
                  className={clsx(
                    "w-full flex items-center justify-between p-3 rounded-xl border transition-all",
                    activeContact.teamLeaderId === member.clerkId
                      ? "bg-[var(--color-brand-cyan)]/10 border-[var(--color-brand-cyan)]/30"
                      : "bg-[#0a0e17] border-white/5 hover:border-white/10"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center text-xs font-bold text-white">
                      {member.name ? member.name.substring(0, 2).toUpperCase() : 'U'}
                    </div>
                    <div className="text-left">
                      <p className="text-sm font-semibold text-white">{member.name}</p>
                      <p className="text-[10px] text-[var(--color-text-muted)]">{member.role}</p>
                    </div>
                  </div>
                  {activeContact.teamLeaderId === member.clerkId && (
                    <Crown className="w-4 h-4 text-yellow-400" />
                  )}
                </button>
              ))}
            </div>

            <button
              onClick={() => setShowLeaderModal(false)}
              className="w-full py-3 bg-white/5 hover:bg-white/10 text-white rounded-xl text-sm font-bold transition-all"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#131826] border border-white/10 rounded-2xl p-6 max-w-sm w-full shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
              <X className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-xl font-bold text-white mb-2">Delete Chat?</h3>
            <p className="text-sm text-[#8696a0] mb-6 leading-relaxed">
              Are you sure you want to delete your conversation with <span className="text-white font-semibold">{contactToDelete?.name || activeContact?.name}</span>? This action cannot be undone.
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => setShowDeleteModal(false)}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-white/5 hover:bg-white/10 text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteChat}
                disabled={deletingChat}
                className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-red-500 hover:bg-red-600 text-white transition-colors disabled:opacity-50"
              >
                {deletingChat ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
