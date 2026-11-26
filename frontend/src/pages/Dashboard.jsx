import { useState } from 'react';
import { useAuth } from '../AuthContext';
import ProfileMenu from '../components/ProfileMenu';
import AccountPage from './AccountPage';
import AssessmentsPage from './AssessmentsPage';
import HomePage from './HomePage';
import MaterialsPage from './MaterialsPage';
import NotesPage from './NotesPage';
import ProgressPage from './ProgressPage';
import QuizPage from './QuizPage';
import SocialsPage from './SocialsPage';
import SubjectsPage from './SubjectsPage';
import TopicsPage from './TopicsPage';
import { ASSESSMENTS, MATERIALS, SUBJECTS } from './dashboardData';
import './Dashboard.css';

const NAV_ITEMS = [
  { name: 'Home', icon: '🏠', label: 'HOME' },
  { name: 'Subjects', icon: '📖', label: 'SUBJECTS' },
  { name: 'Topics', icon: '▦', label: 'TOPICS' },
  { name: 'Assessments', icon: '🏅', label: 'ASSESSMENTS' },
  { name: 'Quiz', icon: '✎', label: 'QUIZ' },
  { name: 'Progress', icon: '↗', label: 'PROGRESS' },
  { name: 'Materials', icon: '📄', label: 'MATERIALS' },
  { name: 'Socials', icon: '💬', label: 'SOCIALS' },
  { name: 'Notes', icon: '📓', label: 'NOTES' },
  { name: 'Account', icon: '👤', label: 'ACCOUNT' },
];

export default function Dashboard() {
  const { user } = useAuth();
  const firstName = user?.fullName?.split(' ')[0] || 'there';
  const [activePage, setActivePage] = useState('Home');
  const [selectedCode, setSelectedCode] = useState(SUBJECTS[0].code);
  const [uploadedName, setUploadedName] = useState('');
  const selectedSubject = SUBJECTS.find((subject) => subject.code === selectedCode) || SUBJECTS[0];
  const topics = SUBJECTS.flatMap((subject) =>
    subject.topics.map((topic, index) => ({ ...topic, subject: subject.code, order: index + 1 })),
  );
  const onUpload = (file) => {
    if (file) setUploadedName(file.name);
  };
  const onNavigate = (page) => setActivePage(page);

  let pageContent;
  switch (activePage) {
    case 'Subjects':
      pageContent = (
        <SubjectsPage
          subjects={SUBJECTS}
          selectedSubject={selectedSubject}
          selectedCode={selectedCode}
          onSelectSubject={setSelectedCode}
          uploadedName={uploadedName}
          onUpload={onUpload}
          onStartQuiz={() => onNavigate('Quiz')}
        />
      );
      break;
    case 'Assessments':
      pageContent = <AssessmentsPage assessments={ASSESSMENTS} onStartQuiz={() => onNavigate('Quiz')} />;
      break;
    case 'Topics':
      pageContent = <TopicsPage subjects={SUBJECTS} />;
      break;
    case 'Quiz':
      pageContent = <QuizPage />;
      break;
    case 'Progress':
      pageContent = <ProgressPage topics={topics} />;
      break;
    case 'Materials':
      pageContent = <MaterialsPage materials={MATERIALS} />;
      break;
    case 'Socials':
      pageContent = <SocialsPage />;
      break;
    case 'Notes':
      pageContent = <NotesPage />;
      break;
    case 'Account':
      pageContent = <AccountPage user={user} />;
      break;
    default:
      pageContent = (
        <HomePage
          firstName={firstName}
          subjects={SUBJECTS}
          assessments={ASSESSMENTS}
          topics={topics}
          onNavigate={onNavigate}
        />
      );
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <span className="dashboard-brand-icon" aria-hidden="true">📖</span>
          <span>AdaptiLearn</span>
        </div>

        <p className="sidebar-label">LEARNING SPACE</p>
        <nav className="dashboard-nav" aria-label="Dashboard pages">
          {NAV_ITEMS.map((item) => (
            <button
              className={`nav-item${activePage === item.name ? ' nav-item-active' : ''}`}
              key={item.name}
              type="button"
              onClick={() => onNavigate(item.name)}
              aria-current={activePage === item.name ? 'page' : undefined}
            >
              <span aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-note">
          <span aria-hidden="true">✦</span>
          <p>Your learning space, organized in one place.</p>
        </div>
        <ProfileMenu />
      </aside>

      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <span>{activePage}</span>
          <span className="preview-label"><span aria-hidden="true">●</span> Sample dashboard</span>
        </header>
        <div className="dashboard-content">{pageContent}</div>
      </main>
    </div>
  );
}
