import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import api from '../api/axios';
import { getSocket } from '../api/socket';
import { useAuth } from './AuthContext';

const GroupsContext = createContext(null);

export function GroupsProvider({ children }) {
  const { user } = useAuth();
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const activeGroupIdRef = useRef(null);

  const refreshGroups = useCallback(async () => {
    if (!user) return;
    const { data } = await api.get('/groups');
    setGroups(data.groups);

    const socket = getSocket();
    if (socket.connected) {
      socket.emit('groups:resync');
    }
  }, [user]);

  const markGroupRead = useCallback(async (groupId) => {
    setGroups((prev) => prev.map((g) => (g.id === groupId ? { ...g, unreadCount: 0 } : g)));
    try {
      await api.post(`/groups/${groupId}/read`);
    } catch (err) {
      // Non-fatal
    }
  }, []);

  const setActiveGroup = useCallback((groupId) => {
    activeGroupIdRef.current = groupId;
  }, []);
  const clearActiveGroup = useCallback(() => {
    activeGroupIdRef.current = null;
  }, []);

  useEffect(() => {
    if (!user) {
      setGroups([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    refreshGroups().finally(() => setLoading(false));
  }, [user, refreshGroups]);

  useEffect(() => {
    if (!user) return undefined;

    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const handleNewMessage = (message) => {
      const isOwnMessage = String(message.sender?._id || message.sender) === String(user.id);
      const isCurrentlyOpen = activeGroupIdRef.current === message.group;

      if (isOwnMessage || isCurrentlyOpen) return;

      setGroups((prev) =>
        prev.map((g) => (g.id === message.group ? { ...g, unreadCount: (g.unreadCount || 0) + 1 } : g))
      );
    };

    socket.on('message:new', handleNewMessage);
    return () => socket.off('message:new', handleNewMessage);
  }, [user]);

  return (
    <GroupsContext.Provider
      value={{ groups, loading, refreshGroups, markGroupRead, setActiveGroup, clearActiveGroup }}
    >
      {children}
    </GroupsContext.Provider>
  );
}

export function useGroups() {
  const ctx = useContext(GroupsContext);
  if (!ctx) throw new Error('useGroups must be used within a GroupsProvider');
  return ctx;
}
