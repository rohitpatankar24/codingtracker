import { Outlet } from 'react-router-dom';
import { GroupsProvider } from '../context/GroupsContext';
import Sidebar from './Sidebar';

export default function AppLayout() {
  return (
    <GroupsProvider>
      <div className="app-shell">
        <Sidebar />
        <Outlet />
      </div>
    </GroupsProvider>
  );
}
