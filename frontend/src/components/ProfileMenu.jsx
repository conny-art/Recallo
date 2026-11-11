import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../AuthContext';
 
function getInitials(fullName = '') {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : '';
  return (first + last).toUpperCase();
}
 
export default function ProfileMenu() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
 
  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setOpen(false);
    };
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);
 
  if (!user) return null;
  const initials = getInitials(user.fullName);
 
  return (
    <div ref={wrapperRef} style={{ position: 'relative', borderTop: '1px solid #cccccc' }}>
      {open && (
        <div
          role="menu"
          style={{ position: 'absolute', bottom: '100%', left: '12px', right: '12px', marginBottom: '8px', padding: '16px', border: '1px solid #cccccc', borderRadius: '16px', backgroundColor: '#ffffff', boxShadow: '0 4px 14px rgba(0,0,0,0.12)', textAlign: 'left' }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ width: '44px', height: '44px', flexShrink: 0, backgroundColor: '#000000', color: '#ffffff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '15px' }}>
              {initials}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#111111', wordBreak: 'break-word' }}>{user.fullName}</div>
              <div style={{ marginTop: '2px', fontSize: '12px', color: '#666666', wordBreak: 'break-all' }}>{user.email}</div>
            </div>
          </div>
          <button
            role="menuitem"
            onClick={() => {
              setOpen(false);
              logout();
            }}
            style={{ marginTop: '14px', width: '100%', padding: '10px', border: 'none', borderRadius: '20px', backgroundColor: '#e8b4b8', fontWeight: 'bold', fontSize: '13px', color: '#111111', cursor: 'pointer' }}
          >
            Log out
          </button>
        </div>
      )}
 
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        style={{ width: '100%', padding: '16px 20px', border: 'none', background: open ? '#d8d8d8' : 'transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between', textAlign: 'left' }}
      >
        <span style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
          <span style={{ width: '34px', height: '34px', flexShrink: 0, backgroundColor: '#000000', color: '#ffffff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '12px' }}>
            {initials}
          </span>
          <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#222222', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {user.fullName}
          </span>
        </span>
        <span style={{ color: '#666666', fontSize: '12px', marginLeft: '8px' }}>{open ? '▼' : '▲'}</span>
      </button>
    </div>
  );
}