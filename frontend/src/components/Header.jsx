import { useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import { SignedIn, SignedOut, SignInButton, UserButton } from '@clerk/clerk-react';
import { Hexagon } from 'lucide-react';
import clsx from 'clsx';
import PostProjectModal from './PostProjectModal';
import { useSocket } from '../context/SocketContext';

export default function Header() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { unreadMessages, unreadNotifications } = useSocket() || { unreadMessages: 0, unreadNotifications: 0 };

  const navItems = [
    { name: 'Home', path: '/' },
    { name: 'Discover', path: '/discover' },
    { name: 'Profile', path: '/profile' },
    { name: 'Messages', path: '/messages', badge: unreadMessages > 0 ? unreadMessages.toString() : null },
    { name: 'Notifications', path: '/notifications', badge: unreadNotifications > 0 ? unreadNotifications.toString() : null },
  ];

  return (
    <>
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/5 bg-[var(--color-bg-dark)]/90 backdrop-blur-md sticky top-0 z-50">
        <Link to="/" className="flex items-center gap-2">
          <Hexagon className="text-[var(--color-brand-cyan)] w-6 h-6" fill="currentColor" />
          <span className="text-xl font-heading font-bold tracking-tight">
            Dev <span className="text-transparent bg-clip-text bg-gradient-to-r from-[var(--color-brand-cyan)] to-[var(--color-brand-purple)]">Collab</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 bg-[#151a25] rounded-full px-2 py-1">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) =>
                clsx(
                  'px-4 py-1.5 rounded-full text-sm font-medium transition-colors relative flex items-center gap-2',
                  isActive
                    ? 'bg-[#1e2536] text-[var(--color-brand-cyan)]'
                    : 'text-[var(--color-text-muted)] hover:text-white hover:bg-white/5'
                )
              }
            >
              {item.name}
              {item.badge && (
                <span className="flex items-center justify-center w-5 h-5 text-[10px] font-bold text-[#0a0e17] bg-[var(--color-brand-cyan)] rounded-full">
                  {item.badge}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsModalOpen(true)}
            className="hidden sm:flex items-center gap-2 px-4 py-1.5 text-sm font-medium border border-white/10 rounded-full hover:bg-white/5 transition-colors"
          >
            + Post Project
          </button>
          
          <SignedIn>
            <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center overflow-hidden border border-[var(--color-brand-cyan)]">
              <UserButton afterSignOutUrl="/" appearance={{ elements: { avatarBox: "w-8 h-8" } }} />
            </div>
          </SignedIn>
          <SignedOut>
            <SignInButton mode="modal">
              <button className="px-4 py-1.5 text-sm font-medium bg-[var(--color-brand-cyan)] text-[#0a0e17] rounded-full hover:bg-[var(--color-brand-cyan)]/90 transition-colors">
                Sign In
              </button>
            </SignInButton>
          </SignedOut>
        </div>
      </header>

      <PostProjectModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
