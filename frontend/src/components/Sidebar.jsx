import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { Plus, UserPlus, LogOut, Hash, Crown, Puzzle, Settings } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useGroups } from '../context/GroupsContext';
import CreateGroupModal from './CreateGroupModal';
import JoinGroupModal from './JoinGroupModal';

export default function Sidebar() {
  const { user, logout } = useAuth();
  const { groups, refreshGroups } = useGroups();
  const [modal, setModal] = useState(null);

  const initials = user?.name?.split(' ').map((p) => p[0]).slice(0, 2).join('').toUpperCase();

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <span className="logo-mark">S</span>
        <span className="logo">Squad</span>
      </div>

      <div className="sidebar-user">
        {user?.avatarUrl ? <img className="avatar" src={user.avatarUrl} alt="" /> : <div className="avatar">{initials}</div>}
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="name">{user?.name}</div>
          <div className="email">{user?.email}</div>
        </div>
      </div>

      <div className="sidebar-groups-label">Your groups</div>
      <nav className="sidebar-groups">
        {groups.map((g) => (
          <NavLink key={g.id} to={`/groups/${g.id}`} className={({ isActive }) => `group-list-item${isActive ? ' active' : ''}`}>
            <div className="group-list-avatar">{g.name.slice(0, 1).toUpperCase()}</div>
            <div style={{ minWidth: 0, flex: 1 }}>
              <div className="name">
                {g.name}
                {g.role === 'admin' && <span className="role-badge admin"><Crown size={10} strokeWidth={2.8} /></span>}
              </div>
              <div className="meta">{g.memberCount} member{g.memberCount === 1 ? '' : 's'}</div>
            </div>
            {g.unreadCount > 0 && <span className="unread-badge">{g.unreadCount > 9 ? '9+' : g.unreadCount}</span>}
          </NavLink>
        ))}
        {groups.length === 0 && (
          <div className="sidebar-empty">
            <Hash size={20} strokeWidth={1.6} />
            <p>No groups yet — create one or join with a code.</p>
          </div>
        )}
      </nav>

      <div className="sidebar-actions">
        <button className="btn btn-ghost" onClick={() => setModal('join')}><UserPlus size={14} strokeWidth={2.3} /> Join</button>
        <button className="btn btn-primary" onClick={() => setModal('create')}><Plus size={14} strokeWidth={2.6} /> Create</button>
      </div>

      <div className="sidebar-signout">
        <NavLink to="/settings/platforms" className="btn btn-ghost" style={{ width: '100%', marginBottom: 8 }}>
          <Settings size={14} strokeWidth={2.3} /> Connect platforms
        </NavLink>
        <NavLink to="/extension" className="btn btn-ghost" style={{ width: '100%', marginBottom: 8 }}>
          <Puzzle size={14} strokeWidth={2.3} /> Browser extension
        </NavLink>
        <button className="btn btn-ghost" style={{ width: '100%' }} onClick={logout}>
          <LogOut size={14} strokeWidth={2.3} /> Sign out
        </button>
      </div>

      {modal === 'create' && (
        <CreateGroupModal onClose={() => setModal(null)} onCreated={() => { setModal(null); refreshGroups(); }} />
      )}
      {modal === 'join' && <JoinGroupModal onClose={() => setModal(null)} />}
    </aside>
  );
}
