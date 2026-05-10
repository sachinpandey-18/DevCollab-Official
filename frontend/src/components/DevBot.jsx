import { useState, useRef, useEffect } from 'react';
import { Bot, Send, Sparkles, X, Loader2, Copy, Check } from 'lucide-react';
import axios from 'axios';

const API = import.meta.env.VITE_API_URL;

const SUGGESTIONS = [
  "How do I optimize React re-renders?",
  "Explain WebRTC in simple terms",
  "Best practices for REST API design",
  "How to implement JWT authentication?",
  "What's the difference between SQL and NoSQL?",
  "Help me write a MongoDB aggregation pipeline"
];

function Message({ msg }) {
  const [copied, setCopied] = useState(false);
  const isBot = msg.role === 'model';

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Render markdown-like formatting
  const renderContent = (text) => {
    if (!text) return null;
    // Split by code blocks
    const parts = text.split(/(```[\s\S]*?```)/g);
    return parts.map((part, i) => {
      if (part.startsWith('```')) {
        const lines = part.slice(3, -3).split('\n');
        const lang = lines[0]?.trim();
        const code = lines.slice(1).join('\n').trim();
        return (
          <div key={i} className="relative mt-3 mb-2 group">
            <div className="flex items-center justify-between bg-[#1e2736] rounded-t-lg px-4 py-1.5">
              <span className="text-[10px] text-[#8696a0] font-mono">{lang || 'code'}</span>
              <button onClick={() => copyCode(code)} className="text-[10px] text-[#8696a0] hover:text-white flex items-center gap-1 transition-colors">
                {copied ? <Check className="w-3 h-3 text-green-400" /> : <Copy className="w-3 h-3" />}
                {copied ? 'Copied!' : 'Copy'}
              </button>
            </div>
            <pre className="bg-[#161b27] rounded-b-lg p-4 overflow-x-auto text-sm font-mono text-[#e9edef] whitespace-pre-wrap">
              <code>{code}</code>
            </pre>
          </div>
        );
      }
      // Inline formatting
      return (
        <span key={i}>
          {part.split('\n').map((line, j) => {
            // Bold: **text**
            const boldLine = line.replace(/\*\*(.*?)\*\*/g, (_, m) => `<strong class="text-white font-semibold">${m}</strong>`);
            // Inline code: `code`
            const codeLine = boldLine.replace(/`([^`]+)`/g, (_, m) => `<code class="bg-[#1e2736] px-1.5 py-0.5 rounded text-[#00e5ff] font-mono text-xs">${m}</code>`);
            return (
              <span key={j}>
                <span dangerouslySetInnerHTML={{ __html: codeLine }} />
                {j < part.split('\n').length - 1 && <br />}
              </span>
            );
          })}
        </span>
      );
    });
  };

  return (
    <div className={`flex gap-3 ${isBot ? '' : 'flex-row-reverse'}`}>
      {isBot && (
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-[#00e5ff] flex items-center justify-center shrink-0">
          <Bot className="w-4 h-4 text-white" />
        </div>
      )}
      <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
        isBot
          ? 'bg-[#1a2332] border border-white/5 text-[#e9edef]'
          : 'bg-gradient-to-br from-purple-600 to-purple-700 text-white ml-auto'
      }`}>
        {msg.streaming
          ? <span>{msg.text}<span className="inline-block w-1.5 h-4 bg-[#00e5ff] animate-pulse ml-0.5 rounded-sm" /></span>
          : renderContent(msg.text)
        }
      </div>
    </div>
  );
}

export default function DevBot({ userProfile }) {
  const [open, setOpen]         = useState(false);
  const [messages, setMessages] = useState([
    { role: 'model', text: `Hey ${userProfile?.name?.split(' ')[0] || 'there'}! 👋 I'm **DevBot**, your AI coding assistant.\n\nI can help you with code, architecture, debugging, tech stack decisions, and more. What are you working on today?` }
  ]);
  const [input, setInput]   = useState('');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const inputRef  = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text) => {
    const userText = (text || input).trim();
    if (!userText || loading) return;
    setInput('');

    const newMessages = [...messages, { role: 'user', text: userText }];
    setMessages(newMessages);
    setLoading(true);

    // Add empty bot message for streaming
    setMessages(prev => [...prev, { role: 'model', text: '', streaming: true }]);

    try {
      const res = await fetch(`${API}/api/ai/devbot`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessages.map(m => ({ role: m.role, text: m.text })),
          userProfile: { name: userProfile?.name, skills: userProfile?.skills }
        })
      });

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setMessages(prev => {
          const copy = [...prev];
          copy[copy.length - 1] = { role: 'model', text: accumulated, streaming: true };
          return copy;
        });
      }
      // Mark streaming done
      setMessages(prev => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'model', text: accumulated, streaming: false };
        return copy;
      });
    } catch (e) {
      setMessages(prev => {
        const copy = [...prev];
        copy[copy.length - 1] = { role: 'model', text: 'Sorry, I ran into an error. Please try again.', streaming: false };
        return copy;
      });
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(o => !o)}
        className={`fixed bottom-6 right-6 z-[150] w-14 h-14 rounded-full shadow-2xl flex items-center justify-center transition-all duration-300 ${
          open
            ? 'bg-red-500 hover:bg-red-600 rotate-90'
            : 'bg-gradient-to-br from-purple-600 to-[#00e5ff] hover:scale-110'
        }`}
        title="DevBot AI Assistant"
      >
        {open ? <X className="w-6 h-6 text-white" /> : <Bot className="w-6 h-6 text-white" />}
      </button>

      {/* Chat window */}
      {open && (
        <div className="fixed bottom-24 right-6 z-[149] w-[400px] h-[560px] flex flex-col bg-[#0d1117] border border-white/10 rounded-2xl shadow-[0_0_60px_rgba(0,0,0,0.8)] overflow-hidden">
          
          {/* Header */}
          <div className="flex items-center gap-3 px-5 py-4 bg-gradient-to-r from-purple-900/50 to-[#00e5ff]/10 border-b border-white/5">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-purple-500 to-[#00e5ff] flex items-center justify-center">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-white font-bold text-sm flex items-center gap-2">
                DevBot
                <span className="text-[10px] bg-purple-500/20 text-purple-300 px-2 py-0.5 rounded-full border border-purple-500/20">AI</span>
              </h3>
              <p className="text-[11px] text-[#8696a0]">Powered by Gemini 1.5 Flash · Always here to help</p>
            </div>
            <div className="ml-auto flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" />
              <span className="text-[10px] text-green-400">Online</span>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth">
            {messages.map((msg, i) => <Message key={i} msg={msg} />)}
            <div ref={bottomRef} />
          </div>

          {/* Suggestions (show only when just 1 message) */}
          {messages.length === 1 && (
            <div className="px-4 pb-2">
              <p className="text-[10px] text-[#8696a0] mb-2 uppercase tracking-wider font-bold">Quick questions</p>
              <div className="flex flex-wrap gap-1.5">
                {SUGGESTIONS.slice(0, 3).map(s => (
                  <button
                    key={s}
                    onClick={() => sendMessage(s)}
                    className="text-[11px] px-3 py-1.5 rounded-full bg-[#1a2332] border border-white/5 text-[#aebac1] hover:text-white hover:border-[#00e5ff]/30 hover:bg-[#00e5ff]/5 transition-all"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="p-4 bg-[#0d1117] border-t border-white/5">
            <div className="flex items-center gap-2 bg-[#1a2332] rounded-xl border border-white/10 focus-within:border-[#00e5ff]/40 transition-colors pr-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={e => setInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Ask me anything dev-related..."
                className="flex-1 bg-transparent px-4 py-3 text-sm text-[#e9edef] placeholder:text-[#8696a0] focus:outline-none"
              />
              <button
                onClick={() => sendMessage()}
                disabled={!input.trim() || loading}
                className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-600 to-[#00e5ff] flex items-center justify-center disabled:opacity-40 hover:scale-105 transition-transform"
              >
                {loading
                  ? <Loader2 className="w-4 h-4 text-white animate-spin" />
                  : <Send className="w-4 h-4 text-white" />
                }
              </button>
            </div>
            <p className="text-[9px] text-[#8696a0] text-center mt-2">Powered by Google Gemini · DevCollab AI</p>
          </div>
        </div>
      )}
    </>
  );
}
