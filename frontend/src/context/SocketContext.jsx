import React, { createContext, useContext, useEffect, useState } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [unreadNotifs, setUnreadNotifs] = useState([]);

  useEffect(() => {
    const newSocket = io('http://localhost:5001', {
      transports: ['websocket', 'polling']
    });

    setSocket(newSocket);

    return () => {
      newSocket.close();
    };
  }, []);

  useEffect(() => {
    if (socket && user) {
      socket.emit('join_user_room', user.id);

      socket.on('urgent_job_alert', (job) => {
        setUnreadNotifs(prev => [{
          id: 'urgent-' + Date.now(),
          type: 'urgent_job',
          payload: { jobTitle: job.title, area: job.area }
        }, ...prev]);
      });

      socket.on('notification', (notif) => {
        setUnreadNotifs(prev => [notif, ...prev]);
      });
    }
  }, [socket, user]);

  return (
    <SocketContext.Provider value={{ socket, unreadNotifs, setUnreadNotifs }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
