import React from 'react'
import { Menu, Bell } from 'lucide-react'

const getInitials = (name = 'Sales') =>
  name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() || '').join('') || 'SL'

export default function Topbar({ title, subtitle, onMenu, onNotifications, user, syncNote }) {
  const formattedDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-trigger" onClick={onMenu} aria-label="Buka menu">
          <Menu size={20} />
        </button>
        <div>
          <h1>{title}</h1>
          <p>{syncNote || subtitle}</p>
        </div>
      </div>
      <div className="topbar-actions">
        <div className="topbar-date">{formattedDate}</div>
        <button className="icon-btn notification-btn" onClick={onNotifications} aria-label="Lihat pesanan pending" title="Lihat pesanan pending">
          <Bell size={18} />
          <i />
        </button>
        <div className="avatar top-avatar">{getInitials(user?.name || 'Firman Alif')}</div>
      </div>
    </header>
  )
}
