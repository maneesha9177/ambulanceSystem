import React, { useState } from 'react';
import { useDigitalTwin } from '../context/DigitalTwinContext';
import type { UserRole } from '../types/digitalTwin';
import {
  Activity,
  Box,
  ChevronDown,
  FileText,
  HeartPulse,
  MapPin,
  Shield,
  UserRound,
} from 'lucide-react';

interface SidebarProps {
  activeView: string;
  setActiveView: (view: string) => void;
}

const navItems = [
  { id: 'dashboard', label: 'Overview', icon: HeartPulse },
  { id: 'digitaltwin', label: '3D Trauma Scan', icon: Box },
  { id: 'monitor', label: 'Live Monitor', icon: Activity },
  { id: 'reports', label: 'AI Scan Report', icon: FileText },
  { id: 'tracking', label: 'Hospital & Route', icon: MapPin },
  { id: 'patient', label: 'Patient & Alerts', icon: UserRound },
];

export const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView }) => {
  const { state, currentUserRole, setCurrentUserRole, currentUserName } = useDigitalTwin();
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);

  const userInitials =
    currentUserName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'DR';

  return (
    <aside className="sidebar-shell">
      <div className="sidebar-brand">
        <div className="sidebar-brand-icon" aria-hidden="true">
          <Shield size={21} />
        </div>
        <div className="sidebar-brand-copy">
          <strong>SMARTCARE</strong>
          <span>Internal Trauma 3D Twin</span>
        </div>
      </div>

      <nav className="sidebar-navigation" aria-label="Main navigation">
        <span className="sidebar-section-label">CLINICAL WORKSPACE</span>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeView === item.id;
          const badgeCount =
            item.id === 'patient' ? state.alerts.filter((a) => !a.acknowledged).length : 0;

          return (
            <button
              key={item.id}
              type="button"
              className={`sidebar-link${isActive ? ' is-active' : ''}`}
              onClick={() => setActiveView(item.id)}
              aria-current={isActive ? 'page' : undefined}
              aria-label={item.label}
              title={item.label}
            >
              <Icon size={18} aria-hidden="true" />
              <span className="sidebar-link-label">{item.label}</span>
              {badgeCount > 0 && (
                <span className="sidebar-count" aria-label={`${badgeCount} active alerts`}>
                  {badgeCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer">
        <label className="sidebar-role-label" htmlFor="active-role">
          Operator Role
        </label>
        <div className="sidebar-role-select">
          <select
            id="active-role"
            value={currentUserRole}
            onFocus={() => setRoleDropdownOpen(true)}
            onBlur={() => setRoleDropdownOpen(false)}
            onChange={(event) => {
              const role = event.target.value as UserRole;
              setCurrentUserRole(role);
              const roleViews: Record<UserRole, string> = {
                DOCTOR: 'doctor',
                PARAMEDIC: 'ambulance',
                HOSPITAL: 'hospital',
                PATIENT: 'patient',
                ADMIN: 'diagnostics',
              };
              setActiveView(roleViews[role]);
            }}
          >
            <option value="DOCTOR">Doctor (Command)</option>
            <option value="PARAMEDIC">Paramedic</option>
            <option value="HOSPITAL">Hospital Ops</option>
          </select>
          <ChevronDown className={roleDropdownOpen ? 'is-rotated' : ''} size={14} aria-hidden="true" />
        </div>
        <div className="sidebar-user">
          <div className="sidebar-user-avatar">{userInitials}</div>
          <div className="sidebar-user-copy">
            <strong>{currentUserName || 'Dr. Evelyn Reed'}</strong>
            <span>{currentUserRole}</span>
          </div>
          <span
            className={`sidebar-connection${state.connectionStatus === 'LIVE' ? ' is-live' : ''}`}
            title={`Connection: ${state.connectionStatus}`}
          >
            <HeartPulse size={13} aria-hidden="true" />
            {state.connectionStatus === 'LIVE' ? 'Live' : 'Demo'}
          </span>
        </div>
      </div>
    </aside>
  );
};
