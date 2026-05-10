import React, { useEffect, useRef, useState } from 'react';
import { PhoneOff, Mic, MicOff, Video, VideoOff, Monitor, MonitorOff, Phone } from 'lucide-react';
import { useSocket } from '../context/SocketContext';

/**
 * Fixed WebRTC VideoCallOverlay
 * Key fixes:
 *  - ICE candidates are QUEUED on the caller side until answer arrives (critical!)
 *  - remoteIdRef is set correctly before ICE candidates can fire
 *  - Screen share uses proper renegotiation with correct target
 *  - call_ended notifies the other party (uses correct remoteIdRef)
 *  - meeting_closed broadcasts to the group room
 */
export default function VideoCallOverlay({
  isIncoming, callerId, offer, targetId, type = 'video',
  isMeetingCall, isAdmin, meetingId, groupId,
  onEndCall
}) {
  const { socket } = useSocket() || {};

  const [micOn, setMicOn]               = useState(true);
  const [videoOn, setVideoOn]           = useState(type !== 'audio');
  const [isScreenSharing, setIsScreenSharing] = useState(false);
  const [callStatus, setCallStatus]     = useState('connecting');
  const [remoteHasVideo, setRemoteHasVideo] = useState(false);
  const [duration, setDuration]         = useState(0);

  const localVideoRef  = useRef(null);
  const remoteVideoRef = useRef(null);
  const pcRef          = useRef(null);
  const localStreamRef = useRef(null);
  // remoteIdRef = socket.id of the other party (set as soon as we know it)
  const remoteIdRef    = useRef(isIncoming ? callerId : null);
  // ICE candidate queue — used by CALLER before answer arrives
  const iceCandidateQueue = useRef([]);
  const durationTimerRef  = useRef(null);
  const endedRef = useRef(false); // prevent double-end

  /* ─── Helper: flush queued ICE candidates ──── */
  const flushIceCandidates = () => {
    if (!pcRef.current || !remoteIdRef.current || !socket) return;
    while (iceCandidateQueue.current.length > 0) {
      const candidate = iceCandidateQueue.current.shift();
      socket.emit('ice_candidate', { targetId: remoteIdRef.current, candidate });
    }
  };

  /* ─── Cleanup ──────────────────────────────── */
  const stopLocalStream = () => {
    localStreamRef.current?.getTracks().forEach(t => t.stop());
    localStreamRef.current = null;
  };
  const cleanupPC = () => {
    pcRef.current?.close();
    pcRef.current = null;
  };

  /* ─── Build RTCPeerConnection ──────────────── */
  const buildPC = () => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun3.l.google.com:19302' },
      ]
    });

    // Remote track received → show remote video
    pc.ontrack = (e) => {
      if (e.streams[0] && remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = e.streams[0];
        setRemoteHasVideo(true);
        setCallStatus('connected');
      }
    };

    // ICE candidate ready to send
    pc.onicecandidate = (e) => {
      if (!e.candidate || !socket) return;
      if (remoteIdRef.current) {
        // Send immediately if we know the remote
        socket.emit('ice_candidate', { targetId: remoteIdRef.current, candidate: e.candidate });
      } else {
        // Queue until we get the answer (caller side only)
        iceCandidateQueue.current.push(e.candidate);
      }
    };

    pc.oniceconnectionstatechange = () => {
      const s = pc.iceConnectionState;
      if (s === 'connected' || s === 'completed') setCallStatus('connected');
      if (s === 'failed') {
        console.warn('[ICE] failed — retrying');
        pc.restartIce?.();
      }
    };

    pcRef.current = pc;
    return pc;
  };

  /* ─── Main signalling effect ───────────────── */
  useEffect(() => {
    if (!socket) return;
    let cancelled = false;

    const start = async () => {
      try {
        const constraints = type === 'audio'
          ? { audio: true, video: false }
          : { audio: true, video: { width: { ideal: 1280 }, height: { ideal: 720 } } };

        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        if (cancelled) { stream.getTracks().forEach(t => t.stop()); return; }

        localStreamRef.current = stream;
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;

        const pc = buildPC();
        stream.getTracks().forEach(track => pc.addTrack(track, stream));

        if (!isIncoming) {
          /* ── CALLER ── */
          const offerSDP = await pc.createOffer();
          await pc.setLocalDescription(offerSDP);
          // ICE gathering starts here, candidates are QUEUED until answer arrives
          socket.emit('video_call_offer', {
            receiverId: targetId,   // clerkId (joined as personal room)
            callerId: socket.id,    // our socket.id so callee can route answer back
            offer: offerSDP,
            type
          });
        } else {
          /* ── CALLEE ── */
          // remoteIdRef already set to callerId (socket.id of caller)
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answerSDP = await pc.createAnswer();
          await pc.setLocalDescription(answerSDP);
          socket.emit('video_call_answer', {
            callerId,             // route back to caller's socket.id
            answer: answerSDP,
            answererSocketId: socket.id  // caller stores this as remoteIdRef
          });
          // Callee can flush immediately (remoteIdRef is set)
          flushIceCandidates();
        }
      } catch (err) {
        console.error('[VideoCall] start error:', err);
      }
    };

    /* ─── Socket event handlers ─── */

    const onAnswer = async ({ answer, answererSocketId }) => {
      const pc = pcRef.current;
      if (!pc || pc.currentRemoteDescription) return;
      // Now we know who the callee is
      if (answererSocketId) {
        remoteIdRef.current = answererSocketId;
        flushIceCandidates(); // ← drain queued ICE candidates NOW
      }
      try {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      } catch (e) { console.error('[VideoCall] setRemoteDescription:', e); }
    };

    const onIce = async ({ candidate }) => {
      const pc = pcRef.current;
      if (!pc || !candidate) return;
      try {
        // Only add if remote description is set
        if (pc.remoteDescription) {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        }
      } catch (e) { /* benign errors */ }
    };

    // Screen share renegotiation from remote
    const onScreenShareOffer = async ({ offer: reOffer, senderSocketId }) => {
      const pc = pcRef.current;
      if (!pc) return;
      try {
        if (senderSocketId) remoteIdRef.current = senderSocketId;
        await pc.setRemoteDescription(new RTCSessionDescription(reOffer));
        const ans = await pc.createAnswer();
        await pc.setLocalDescription(ans);
        // Send answer BACK to the one who sent the screen share offer
        socket.emit('screen_share_answer', {
          targetId: senderSocketId || remoteIdRef.current,
          answer: ans
        });
      } catch (e) { console.error('[ScreenShare] renegotiation error:', e); }
    };

    const onScreenShareAnswer = async ({ answer: reAnswer }) => {
      const pc = pcRef.current;
      if (!pc) return;
      try { await pc.setRemoteDescription(new RTCSessionDescription(reAnswer)); }
      catch (e) { console.error('[ScreenShare] answer error:', e); }
    };

    const onCallEnded = () => {
      if (endedRef.current) return;
      endedRef.current = true;
      setCallStatus('ended');
      setTimeout(() => { stopLocalStream(); cleanupPC(); onEndCall?.(); }, 1500);
    };

    const onMeetingClosed = ({ meetingId: closedId }) => {
      if (closedId === meetingId) onCallEnded();
    };

    socket.on('video_call_answer',   onAnswer);
    socket.on('ice_candidate',       onIce);
    socket.on('screen_share_offer',  onScreenShareOffer);
    socket.on('screen_share_answer', onScreenShareAnswer);
    socket.on('call_ended',          onCallEnded);
    socket.on('meeting_closed',      onMeetingClosed);

    start();

    return () => {
      cancelled = true;
      socket.off('video_call_answer',   onAnswer);
      socket.off('ice_candidate',       onIce);
      socket.off('screen_share_offer',  onScreenShareOffer);
      socket.off('screen_share_answer', onScreenShareAnswer);
      socket.off('call_ended',          onCallEnded);
      socket.off('meeting_closed',      onMeetingClosed);
      clearInterval(durationTimerRef.current);
      stopLocalStream();
      cleanupPC();
    };
  }, [socket]);

  /* ─── Duration timer ──── */
  useEffect(() => {
    if (callStatus === 'connected') {
      durationTimerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    } else {
      clearInterval(durationTimerRef.current);
    }
    return () => clearInterval(durationTimerRef.current);
  }, [callStatus]);

  const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

  /* ─── Controls ────────── */
  const toggleMic = () => {
    localStreamRef.current?.getAudioTracks().forEach(t => { t.enabled = !micOn; });
    setMicOn(v => !v);
  };

  const toggleVideo = () => {
    localStreamRef.current?.getVideoTracks().forEach(t => { t.enabled = !videoOn; });
    setVideoOn(v => !v);
  };

  const toggleScreenShare = async () => {
    const pc = pcRef.current;
    if (!pc || !socket) return;

    if (isScreenSharing) {
      // ── Stop screen share, revert to camera ──
      try {
        const camStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        const camTrack  = camStream.getVideoTracks()[0];
        const sender    = pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) await sender.replaceTrack(camTrack);

        const audioTrack = localStreamRef.current?.getAudioTracks()[0];
        const newStream  = new MediaStream([camTrack, audioTrack].filter(Boolean));
        localStreamRef.current = newStream;
        if (localVideoRef.current) localVideoRef.current.srcObject = newStream;

        // Renegotiate so remote sees camera again
        const reOffer = await pc.createOffer();
        await pc.setLocalDescription(reOffer);
        socket.emit('screen_share_offer', {
          targetId: remoteIdRef.current,
          offer: reOffer,
          senderSocketId: socket.id
        });
        setIsScreenSharing(false);
      } catch (e) { console.error('[ScreenShare] stop error:', e); }
    } else {
      // ── Start screen share ──
      try {
        const screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: false });
        const screenTrack  = screenStream.getVideoTracks()[0];
        const sender       = pc.getSenders().find(s => s.track?.kind === 'video');
        if (sender) await sender.replaceTrack(screenTrack);

        const audioTrack = localStreamRef.current?.getAudioTracks()[0];
        const newStream  = new MediaStream([screenTrack, audioTrack].filter(Boolean));
        localStreamRef.current = newStream;
        if (localVideoRef.current) localVideoRef.current.srcObject = newStream;

        // Renegotiate — remote now sees screen
        const reOffer = await pc.createOffer();
        await pc.setLocalDescription(reOffer);
        socket.emit('screen_share_offer', {
          targetId: remoteIdRef.current,
          offer: reOffer,
          senderSocketId: socket.id
        });
        setIsScreenSharing(true);

        // Auto-revert when browser stop-share is clicked
        screenTrack.onended = () => {
          setIsScreenSharing(true); // force state to 'sharing' so toggle stops it
          toggleScreenShare();
        };
      } catch (e) { console.error('[ScreenShare] start error:', e); }
    }
  };

  /* ─── End call ─────────── */
  const handleEndCall = (notify = true) => {
    if (endedRef.current) return;
    endedRef.current = true;

    if (notify && socket) {
      // Notify the other party
      // If we have remoteIdRef (socket.id), use it. 
      // Otherwise, use targetId (clerkId/groupId) to cancel the call while ringing.
      const finalTargetId = remoteIdRef.current || targetId;
      if (finalTargetId) {
        socket.emit('call_ended', { targetId: finalTargetId });
      }
      // If admin ends meeting, close it for everyone in the group
      if (isMeetingCall && groupId && meetingId) {
        socket.emit('meeting_closed', { meetingId, groupId });
      }
    }
    stopLocalStream();
    cleanupPC();
    clearInterval(durationTimerRef.current);
    onEndCall?.();
  };

  /* ─── Render ────────────── */
  return (
    <div className="fixed inset-0 z-[200] bg-black flex flex-col">
      {/* Remote video fills everything */}
      <div className="relative flex-1 bg-[#0a0e17] overflow-hidden">

        <video
          ref={remoteVideoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />

        {/* Connecting / ended state */}
        {callStatus !== 'connected' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-[var(--color-bg-dark)] to-[var(--color-bg-card)]">
            <div className={`w-32 h-32 rounded-3xl flex items-center justify-center mb-8 border-2 transition-all shadow-2xl ${
              callStatus === 'ended'
                ? 'border-red-500/50 bg-red-500/10'
                : 'border-[var(--color-brand-cyan)]/40 bg-[var(--color-brand-cyan)]/10 animate-pulse'
            }`}>
              {callStatus === 'ended'
                ? <PhoneOff className="w-14 h-14 text-red-400" />
                : <Phone className="w-14 h-14 text-[var(--color-brand-cyan)]" />
              }
            </div>
            <h2 className="text-3xl font-heading font-bold text-white mb-2">
              {callStatus === 'ended' ? 'Call Ended' : isIncoming ? 'Incoming Call...' : 'Calling...'}
            </h2>
            {callStatus !== 'ended' && (
              <div className="flex gap-2 mt-4">
                {[0, 150, 300].map(d => (
                  <span key={d} className="w-2.5 h-2.5 rounded-full bg-[var(--color-brand-cyan)] animate-bounce" style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Top info bar */}
        {callStatus === 'connected' && (
          <div className="absolute top-0 inset-x-0 flex items-center justify-between px-6 py-4 bg-gradient-to-b from-black/70 to-transparent pointer-events-none">
            <span className="text-white/80 text-sm font-bold">
              {isScreenSharing ? '● Screen Sharing' : type === 'audio' ? '🎙 Voice Call' : '📹 Video Call'}
            </span>
            <span className="text-white/70 text-sm font-mono bg-black/40 px-3 py-1 rounded-full">{fmt(duration)}</span>
          </div>
        )}

        {/* Local video PiP — bottom right */}
        <div className="absolute bottom-24 right-5 w-44 aspect-video rounded-2xl overflow-hidden border-2 border-white/10 shadow-2xl bg-[var(--color-bg-dark)] backdrop-blur-xl">
          <video
            ref={localVideoRef}
            autoPlay
            playsInline
            muted
            className={`w-full h-full object-cover ${isScreenSharing ? '' : 'scale-x-[-1]'}`}
          />
          <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
            {!micOn    && <span className="bg-red-500/90 text-white text-[9px] px-2 py-0.5 rounded-lg font-black shadow-lg">MUTED</span>}
            {!videoOn  && <span className="bg-red-500/90 text-white text-[9px] px-2 py-0.5 rounded-lg font-black shadow-lg">CAM OFF</span>}
            {isScreenSharing && <span className="bg-[var(--color-brand-cyan)] text-[#0a0e17] text-[9px] px-2 py-0.5 rounded-lg font-black shadow-lg">SCREEN</span>}
          </div>
        </div>

        {/* Controls bar */}
        <div className="absolute bottom-8 inset-x-0 flex items-center justify-center gap-3">
          <div className="flex items-center gap-3 px-8 py-4 bg-[var(--color-bg-card)]/60 backdrop-blur-2xl rounded-3xl border border-white/10 shadow-2xl">

            <ControlBtn active={!micOn} danger={!micOn} onClick={toggleMic} title={micOn ? 'Mute' : 'Unmute'}>
              {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </ControlBtn>

            {type !== 'audio' && (
              <ControlBtn active={!videoOn} danger={!videoOn} onClick={toggleVideo} title={videoOn ? 'Turn off camera' : 'Turn on camera'}>
                {videoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
              </ControlBtn>
            )}

            <ControlBtn active={isScreenSharing} accent onClick={toggleScreenShare} title={isScreenSharing ? 'Stop sharing' : 'Share screen'}>
              {isScreenSharing ? <MonitorOff className="w-5 h-5" /> : <Monitor className="w-5 h-5" />}
            </ControlBtn>

            <div className="w-px h-8 bg-white/10 mx-2" />

            {/* End call */}
            <button
              onClick={() => handleEndCall(true)}
              title={isMeetingCall && isAdmin ? 'End meeting for all' : 'End call'}
              className="flex items-center gap-3 px-6 py-4 rounded-2xl bg-red-500 hover:bg-red-600 text-white transition-all shadow-[0_0_30px_rgba(239,68,68,0.3)] active:scale-95"
            >
              <PhoneOff className="w-5 h-5" />
              {isMeetingCall && isAdmin && <span className="text-xs font-black uppercase tracking-wider">End for all</span>}
            </button>

          </div>
        </div>
      </div>
    </div>
  );
}

/* Reusable control button */
function ControlBtn({ children, onClick, title, active, danger, accent }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`p-3.5 rounded-2xl transition-all shadow-lg active:scale-95 ${
        danger   ? 'bg-red-500 hover:bg-red-600 text-white shadow-red-500/20' :
        accent   ? (active ? 'bg-[var(--color-brand-cyan)] text-[#0a0e17] shadow-[var(--color-brand-cyan)]/20' : 'bg-white/5 hover:bg-white/10 text-white border border-white/5') :
        active   ? 'bg-white/20 text-white shadow-inner' :
                   'bg-white/5 hover:bg-white/10 text-white border border-white/5'
      }`}
    >
      {children}
    </button>
  );
}
