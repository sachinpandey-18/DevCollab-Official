import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from '@clerk/clerk-react';
import axios from 'axios';

const SocketContext = createContext(null);

export const useSocket = () => {
  return useContext(SocketContext);
};

export const SocketProvider = ({ children }) => {
  const { getToken, userId } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);

  useEffect(() => {
    if (!userId) return;

    const newSocket = io(import.meta.env.VITE_API_URL, {
      auth: async (cb) => {
        const token = await getToken();
        cb({ token });
      }
    });

    setSocket(newSocket);

    newSocket.on('connect', () => {
      newSocket.emit('join_user_room', userId);
    });

    // Listen for global incoming messages to update badge
    newSocket.on('receive_message', () => {
      setUnreadMessages(prev => prev + 1);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [userId, getToken]);

  useEffect(() => {
    // Initial fetch of unread notifications
    if (!userId) return;
    const fetchUnread = async () => {
      try {
        const token = await getToken();
        const res = await axios.get(`${import.meta.env.VITE_API_URL}/api/notifications`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        const unreadNotifs = res.data.filter(n => !n.read).length;
        setUnreadNotifications(unreadNotifs);
      } catch (err) {}
    };
    fetchUnread();
  }, [userId, getToken]);

  return (
    <SocketContext.Provider value={{ socket, unreadMessages, setUnreadMessages, unreadNotifications, setUnreadNotifications }}>
      {children}
    </SocketContext.Provider>
  );
};
