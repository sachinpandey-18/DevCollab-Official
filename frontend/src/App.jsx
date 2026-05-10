import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useUser, useAuth } from '@clerk/clerk-react';
import axios from 'axios';
import Header from './components/Header';
import Home from './pages/Home';
import Messages from './pages/Messages';
import Discover from './pages/Discover';
import Profile from './pages/Profile';
import Notifications from './pages/Notifications';
import Portfolio from './pages/Portfolio';

function App() {
  const { user, isLoaded, isSignedIn } = useUser();
  const { getToken } = useAuth();

  useEffect(() => {
    const syncUser = async () => {
      if (isLoaded && isSignedIn && user) {
        try {
          const token = await getToken();
          await axios.post(`${import.meta.env.VITE_API_URL}/api/users/sync`, {
            email_addresses: user.emailAddresses,
            first_name: user.firstName,
            last_name: user.lastName,
            image_url: user.imageUrl
          }, {
            headers: { Authorization: `Bearer ${token}` }
          });
        } catch (err) {
          console.error("Failed to sync user", err);
        }
      }
    };
    syncUser();
  }, [isLoaded, isSignedIn, user, getToken]);

  return (
    <Router>
      <div className="min-h-screen bg-[var(--color-bg-dark)] text-[var(--color-text-main)] flex flex-col font-sans">
        <Header />
        <main className="flex-1 overflow-y-auto">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/discover" element={<Discover />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/messages" element={<Messages />} />
            <Route path="/notifications" element={<Notifications />} />
            <Route path="/portfolio/:clerkId" element={<Portfolio />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}


export default App;
