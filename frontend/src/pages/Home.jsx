import { Activity, MessageSquare, Star, Zap, UserCheck, GitBranch } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Home() {
  const stats = [
    { label: 'Developers', value: '12.4k' },
    { label: 'Active Projects', value: '3.8k' },
    { label: 'Collaborations', value: '940' },
    { label: 'Satisfaction', value: '98%' },
  ];

  const features = [
    {
      title: 'Smart Matching',
      description: 'Algorithm matches you on skills, availability, and project type.',
      icon: <Activity className="w-5 h-5 text-pink-500" />,
      bg: 'bg-pink-500/10'
    },
    {
      title: 'Built-in Messaging',
      description: 'Chat directly with collaborators without leaving the platform.',
      icon: <MessageSquare className="w-5 h-5 text-purple-500" />,
      bg: 'bg-purple-500/10'
    },
    {
      title: 'Verified Reviews',
      description: 'Build reputation through real project reviews and ratings.',
      icon: <Star className="w-5 h-5 text-yellow-500" />,
      bg: 'bg-yellow-500/10'
    },
    {
      title: 'Instant Requests',
      description: 'Send collab requests. Project owners get notified instantly.',
      icon: <Zap className="w-5 h-5 text-orange-500" />,
      bg: 'bg-orange-500/10'
    },
    {
      title: 'Skill Profiling',
      description: 'Showcase proficiency levels. Let the right projects find you.',
      icon: <UserCheck className="w-5 h-5 text-red-500" />,
      bg: 'bg-red-500/10'
    },
    {
      title: 'GitHub Integration',
      description: 'Link GitHub and let your repositories speak for themselves.',
      icon: <GitBranch className="w-5 h-5 text-blue-500" />,
      bg: 'bg-blue-500/10'
    }
  ];

  return (
    <div className="flex flex-col items-center pt-20 px-6 pb-24">
      {/* Online Badge */}
      <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0d1624] border border-[#1e2d45] mb-12 shadow-[0_0_15px_rgba(0,229,255,0.1)]">
        <div className="w-2 h-2 rounded-full bg-[var(--color-brand-cyan)] animate-pulse"></div>
        <span className="text-sm text-[var(--color-brand-cyan)] font-medium">1,240 developers online now</span>
      </div>

      {/* Hero Header */}
      <h1 className="text-5xl md:text-7xl font-heading font-extrabold text-center leading-tight mb-6 max-w-4xl tracking-tight">
        Find developers who<br />
        <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-brand-cyan)] to-[var(--color-brand-purple)]">build with you</span>
      </h1>

      {/* Subtitle */}
      <p className="text-[var(--color-text-muted)] text-lg md:text-xl text-center max-w-2xl mb-10">
        Connect with skilled developers, collaborate on real projects, and build your portfolio together.
      </p>

      {/* CTAs */}
      <div className="flex items-center gap-4 mb-20">
        <Link to="/discover" className="px-6 py-3 rounded-full bg-[var(--color-brand-cyan)] text-[#0a0e17] font-semibold hover:bg-[var(--color-brand-cyan)]/90 transition-colors shadow-[0_0_20px_rgba(0,229,255,0.3)] inline-block">
          Explore Projects
        </Link>
        <Link to="/profile" className="px-6 py-3 rounded-full bg-white/5 text-white font-semibold border border-white/10 hover:bg-white/10 transition-colors inline-block">
          View Profile
        </Link>
      </div>

      {/* Stats */}
      <div className="flex items-center justify-center gap-8 md:gap-16 mb-24">
        {stats.map((stat, i) => (
          <div key={i} className="text-center">
            <div className="text-3xl md:text-4xl font-heading font-extrabold mb-1">{stat.value}</div>
            <div className="text-sm text-[var(--color-text-muted)]">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl w-full">
        {features.map((feat, i) => (
          <div key={i} className="bg-[var(--color-bg-card)] border border-white/5 rounded-2xl p-6 hover:border-white/10 transition-colors group">
            <div className={`w-10 h-10 rounded-xl ${feat.bg} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
              {feat.icon}
            </div>
            <h3 className="text-lg font-heading font-semibold mb-2">{feat.title}</h3>
            <p className="text-[var(--color-text-muted)] text-sm leading-relaxed">
              {feat.description}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
