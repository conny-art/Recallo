import React, { useState } from 'react';

export default function App() {
  const [activeTab, setActiveTab] = useState('Home');

  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%', fontFamily: 'sans-serif', backgroundColor: '#ffffff', margin: 0, overflowX: 'hidden' }}>
      {/* Left Sidebar */}
      <aside style={{ width: '240px', backgroundColor: '#e5e5e5', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRight: '1px solid #cccccc', flexShrink: 0 }}>
        <div>
          {/* Header */}
          <div style={{ padding: '20px 24px 10px 24px', fontSize: '11px', fontWeight: 'bold', color: '#666666', letterSpacing: '1px' }}>
            DESKTOP - 1
          </div>

          {/* Navigation Items */}
          <nav style={{ display: 'flex', flexDirection: 'column', marginTop: '10px' }}>
            {[
              { name: 'Home', icon: '🏠', label: 'HOME' },
              { name: 'Subjects', icon: '📖', label: 'SUBJECTS' },
              { name: 'Socials', icon: '💬', label: 'SOCIALS' },
              { name: 'Notes', icon: '📓', label: 'NOTES' },
            ].map((tab) => (
              <button
                key={tab.name}
                onClick={() => setActiveTab(tab.name)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                  padding: '14px 24px',
                  border: 'none',
                  background: activeTab === tab.name ? '#d0d0d0' : 'transparent',
                  cursor: 'pointer',
                  fontWeight: 'bold',
                  fontSize: '14px',
                  color: '#111111',
                  textAlign: 'left',
                  width: '100%',
                }}
              >
                <span style={{ fontSize: '18px' }}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>

        {/* User Profile Footer */}
        <div style={{ padding: '16px 20px', borderTop: '1px solid #cccccc', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ width: '34px', height: '34px', backgroundColor: '#000000', color: '#ffffff', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '12px' }}>
              NG
            </div>
            <span style={{ fontWeight: 'bold', fontSize: '13px', color: '#222222' }}>Nathaniel De Guzman</span>
          </div>
          <span style={{ color: '#666666', fontSize: '12px' }}>▲</span>
        </div>
      </aside>

      {/* Main Content Area */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', overflowY: 'auto' }}>
        {/* Top Header Menu Bar */}
        <header style={{ height: '56px', borderBottom: '1px solid #eeeeee', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 24px' }}>
          <button style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer' }}>☰</button>
        </header>

        {/* Dashboard Content Container */}
        <div style={{ padding: '32px' }}>
          {/* Subject Overview Card with Upload Button */}
          <div style={{ backgroundColor: '#dcdcdc', borderRadius: '30px', padding: '10px 24px', display: 'inline-flex', alignItems: 'center', justifyContent: 'space-between', gap: '40px', width: '100%', maxWidth: '580px', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
            <h2 style={{ margin: 0, fontWeight: 'bold', fontSize: '18px', color: '#111111' }}>Subject Overview</h2>
            <button 
              onClick={() => alert("Upload file action triggered!")}
              style={{ backgroundColor: '#e8b4b8', border: 'none', borderRadius: '20px', padding: '8px 16px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}
            >
              <span>📤</span>
              <span>Upload Your File</span>
            </button>
          </div>

          {/* Dynamic Tab Views */}
          <div style={{ marginTop: '32px', color: '#444444', lineHeight: '1.6' }}>
            {activeTab === 'Home' && (
              <p>Welcome back, Nathaniel! Select a subject or upload your syllabus to begin tracking your learning progress.</p>
            )}
            {activeTab === 'Subjects' && (
              <p>Your enrolled subjects and course modules will appear here, ready to sync with your Spring Boot backend endpoints.</p>
            )}
            {activeTab === 'Socials' && (
              <p>Collaborate with your peers and section mates in Section G01.</p>
            )}
            {activeTab === 'Notes' && (
              <p>Access your organized topic notes and generated quiz summaries.</p>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}