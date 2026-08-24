import React from 'react';
import { Home, Compass, Settings, Database, Server, Box, Filter } from 'lucide-react';

export default function SidebarMenu({ onToggleFilter, isFilterActive }) {
  return (
    <div className="sidebar">
      <Home className="sidebar-icon active" size={24} />
      
      <div style={{ flex: 1 }}></div>
    </div>
  );
}
