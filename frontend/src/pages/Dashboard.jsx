import { useState } from "react";
import { useRef } from "react";
import { useAuth } from '../AuthContext';
import ProfileMenu from '../components/ProfileMenu';
 
const SUBJECTS = [
  {
    code: 'CSIT321',
    name: 'Applications Development',
    description: 'Applications Development and Emerging Technology',
    topics: [
      { title: 'Entity Relationship Diagrams & Attributes', score: 90 },
      { title: 'UML Use Case & Activity Diagrams', score: 60 },
      { title: 'Class Diagrams & Object Modeling', score: 75 },
    ],
  },
  {
    code: 'CSIT301',
    name: 'Data Structures & Algorithms',
    description: 'Data Structures and Algorithm Analysis',
    topics: [
      { title: 'Sorting & Searching Algorithms', score: 85 },
      { title: 'Trees & Graph Traversal', score: 55 },
    ],
  },
];
 
const NAV_ITEMS = [
  { name: 'Home', icon: '🏠', label: 'HOME' },
  { name: 'Subjects', icon: '📖', label: 'SUBJECTS' },
  { name: 'Socials', icon: '💬', label: 'SOCIALS' },
  { name: 'Notes', icon: '📓', label: 'NOTES' },
];
 
function getStatus(score) {
  if (score >= 85) return { label: 'Mastered', icon: '✓', bg: '#d7f0df', color: '#1d6b3a', border: '#a8d9b8' };
  if (score < 70) return { label: 'Needs Review', icon: '⚠', bg: '#fdebc8', color: '#8a5a00', border: '#f0cf8a' };
  return { label: 'In Progress', icon: '●', bg: '#dbe6fb', color: '#244a9e', border: '#b3c8f2' };
}
 
const PINK = '#e8b4b8';
const GRAY_PILL = '#dcdcdc';
 
export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const [activeTab, setActiveTab] = useState('Home');
  const [subjectTab, setSubjectTab] = useState('topics');
  const [selectedCode, setSelectedCode] = useState(SUBJECTS[0].code);
  const [uploadedName, setUploadedName] = useState('');
  const fileInputRef = useRef(null);
 
  const selected = SUBJECTS.find((s) => s.code === selectedCode);
  const weakestTopic = [...selected.topics].sort((a, b) => a.score - b.score)[0];
 
  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedName(file.name);
  };
 
  const startQuiz = () => {
    setSubjectTab('quiz');
    setActiveTab('Subjects');
  };
 
  const overviewPill = (
    <div style={{ backgroundColor: GRAY_PILL, borderRadius: '30px', padding: '10px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px', width: '100%', maxWidth: '640px', boxSizing: 'border-box' }}>
      <div>
        <h2 style={{ margin: 0, fontWeight: 'bold', fontSize: '18px', color: '#111111' }}>Subject Overview</h2>
        <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#555555' }}>
          {uploadedName ? `Uploaded: ${uploadedName}` : 'Select a subject or upload your syllabus.'}
        </p>
      </div>
      <button
        onClick={() => fileInputRef.current?.click()}
        style={{ backgroundColor: PINK, border: 'none', borderRadius: '20px', padding: '8px 16px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}
      >
        <span>📤</span>
        <span>Upload Your File</span>
      </button>
      <input ref={fileInputRef} type="file" accept=".pdf,.doc,.docx,.txt" onChange={handleFile} style={{ display: 'none' }} />
    </div>
  );
 
  const subTabButton = (key, label, icon) => (
    <button
      onClick={() => setSubjectTab(key)}
      style={{
        display: 'flex', alignItems: 'center', gap: '8px', padding: '10px 4px', marginRight: '24px',
        background: 'none', border: 'none', cursor: 'pointer', fontSize: '14px', fontWeight: 'bold',
        color: subjectTab === key ? '#111111' : '#777777',
        borderBottom: subjectTab === key ? `3px solid ${PINK}` : '3px solid transparent',
      }}
    >
      <span>{icon}</span>
      <span>{label}</span>
    </button>
  );
 
  const subjectsDashboard = (
    <div style={{ marginTop: '28px' }}>
      {/* Sub tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #e2e2e2' }}>
        {subTabButton('topics', 'Subjects & Syllabus Topics', '📄')}
        {subTabButton('quiz', 'Practice Quiz', '🏅')}
      </div>
 
      <div style={{ display: 'flex', gap: '24px', marginTop: '24px', alignItems: 'flex-start', flexWrap: 'wrap' }}>
        {/* Enrolled subjects */}
        <div style={{ width: '260px', flexShrink: 0 }}>
          <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#666666', letterSpacing: '1px', marginBottom: '12px' }}>
            ENROLLED SUBJECTS
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {SUBJECTS.map((s) => {
              const isSelected = s.code === selectedCode;
              return (
                <button
                  key={s.code}
                  onClick={() => setSelectedCode(s.code)}
                  style={{
                    textAlign: 'left', padding: '14px 16px', borderRadius: '16px', cursor: 'pointer',
                    backgroundColor: isSelected ? GRAY_PILL : '#f3f3f3',
                    border: isSelected ? '2px solid #111111' : '2px solid transparent',
                  }}
                >
                  <span style={{ display: 'inline-block', backgroundColor: PINK, borderRadius: '8px', padding: '2px 8px', fontSize: '11px', fontWeight: 'bold', color: '#111111' }}>
                    {s.code}
                  </span>
                  <div style={{ marginTop: '8px', fontWeight: 'bold', fontSize: '14px', color: '#111111' }}>
                    {s.code} - {s.name}
                  </div>
                  <div style={{ marginTop: '4px', fontSize: '12px', color: '#666666' }}>
                    {s.topics.length} Topics Extracted
                  </div>
                </button>
              );
            })}
          </div>
        </div>
 
        {/* Detail panel */}
        <div style={{ flex: 1, minWidth: '320px', backgroundColor: '#f3f3f3', borderRadius: '24px', padding: '24px', boxSizing: 'border-box' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '16px', paddingBottom: '16px', borderBottom: '1px solid #dddddd' }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '20px', color: '#111111' }}>{selected.code} - {selected.name}</h3>
              <p style={{ margin: '4px 0 0 0', fontSize: '13px', color: '#555555' }}>{selected.description}</p>
            </div>
            <button
              onClick={startQuiz}
              style={{ backgroundColor: PINK, border: 'none', borderRadius: '20px', padding: '8px 18px', fontWeight: 'bold', fontSize: '13px', cursor: 'pointer', flexShrink: 0 }}
            >
              Start Quiz →
            </button>
          </div>
 
          {subjectTab === 'topics' ? (
            <>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#666666', letterSpacing: '1px', margin: '20px 0 12px 0' }}>
                SYLLABUS TOPICS & MASTERY
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {selected.topics.map((t, i) => {
                  const status = getStatus(t.score);
                  return (
                    <div key={t.title} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', backgroundColor: '#ffffff', borderRadius: '16px', padding: '14px 18px', border: '1px solid #e5e5e5' }}>
                      <div>
                        <div style={{ fontWeight: 'bold', fontSize: '14px', color: '#111111' }}>{i + 1}. {t.title}</div>
                        <div style={{ marginTop: '4px', fontSize: '12px', color: '#666666' }}>Score: {t.score}%</div>
                      </div>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: status.bg, color: status.color, border: `1px solid ${status.border}`, borderRadius: '14px', padding: '4px 12px', fontSize: '12px', fontWeight: 'bold', whiteSpace: 'nowrap' }}>
                        <span>{status.icon}</span>
                        <span>{status.label}</span>
                      </span>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div style={{ marginTop: '20px', color: '#444444', lineHeight: '1.6', fontSize: '14px' }}>
              <div style={{ fontSize: '12px', fontWeight: 'bold', color: '#666666', letterSpacing: '1px', marginBottom: '12px' }}>
                PRACTICE QUIZ
              </div>
              <p style={{ margin: 0 }}>
                Suggested starting point: <strong>{weakestTopic.title}</strong> ({weakestTopic.score}%).
              </p>
              <p style={{ margin: '8px 0 0 0' }}>
                Quiz questions will be generated from your syllabus once this connects to your Spring Boot backend.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
 
 
  return (
    <div style={{ display: 'flex', minHeight: '100vh', width: '100%', fontFamily: 'sans-serif', backgroundColor: '#ffffff', margin: 0 }}>
      {/* Left Sidebar */}
      <aside style={{ width: '240px', backgroundColor: '#e5e5e5', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRight: '1px solid #cccccc', flexShrink: 0 }}>
        <nav style={{ display: 'flex', flexDirection: 'column', marginTop: '56px' }}>
          {NAV_ITEMS.map((tab) => (
            <button
              key={tab.name}
              onClick={() => setActiveTab(tab.name)}
              style={{
                display: 'flex', alignItems: 'center', gap: '16px', padding: '14px 24px', border: 'none',
                background: activeTab === tab.name ? '#d0d0d0' : 'transparent',
                cursor: 'pointer', fontWeight: 'bold', fontSize: '14px', color: '#111111', textAlign: 'left', width: '100%',
              }}
            >
              <span style={{ fontSize: '18px' }}>{tab.icon}</span>
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
 
        <ProfileMenu />
      </aside>
 
      {/* Main Content Area */}
      <main style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', backgroundColor: '#ffffff', overflowY: 'auto' }}>
        <header style={{ height: '56px', borderBottom: '1px solid #eeeeee', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', padding: '0 24px', flexShrink: 0 }}>
          <button style={{ background: 'none', border: 'none', fontSize: '22px', cursor: 'pointer' }}>☰</button>
        </header>
 
        <div style={{ padding: '32px', textAlign: 'left' }}>
          {(activeTab === 'Home' || activeTab === 'Subjects') && overviewPill}
 
          {activeTab === 'Home' && (
            <>
              <p style={{ marginTop: '24px', color: '#444444', lineHeight: '1.6' }}>
                Welcome back, {firstName}! Select a subject or upload your syllabus to begin tracking your learning progress.
              </p>
              {subjectsDashboard}
            </>
          )}
 
          {activeTab === 'Subjects' && subjectsDashboard}
 
          {activeTab === 'Socials' && (
            <p style={{ color: '#444444', lineHeight: '1.6' }}>Collaborate with your peers and section mates in Section G01.</p>
          )}
          {activeTab === 'Notes' && (
            <p style={{ color: '#444444', lineHeight: '1.6' }}>Access your organized topic notes and generated quiz summaries.</p>
          )}
        </div>
      </main>
    </div>
  );
}