import { useCallback, useEffect, useState } from 'react';
import { API_URL } from '../api/config';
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
  const studentId = user?.id;
  const firstName = user?.fullName?.split(' ')[0] || 'there';

  const [activePage, setActivePage] = useState('Home');
  const [materialsTopicId, setMaterialsTopicId] = useState(null);
  const [activeAssessmentId, setActiveAssessmentId] = useState(null);

  const [subjects, setSubjects] = useState([]);
  const [topics, setTopics] = useState([]);
  const [assessments, setAssessments] = useState([]);
  const [results, setResults] = useState([]);

  const loadDashboardData = useCallback(async () => {
    if (!studentId) return;
    try {
      const [subjectsRes, topicsRes, assessmentsRes, questionsRes, progressRes, resultsRes] = await Promise.all([
        fetch(`${API_URL}/api/subjects`),
        fetch(`${API_URL}/api/topics`),
        fetch(`${API_URL}/api/assessments`),
        fetch(`${API_URL}/api/questions`),
        fetch(`${API_URL}/api/progress`),
        fetch(`${API_URL}/api/results`),
      ]);

      const [allSubjects, allTopics, allAssessments, allQuestions, allProgress, allResults] = await Promise.all([
        subjectsRes.ok ? subjectsRes.json() : [],
        topicsRes.ok ? topicsRes.json() : [],
        assessmentsRes.ok ? assessmentsRes.json() : [],
        questionsRes.ok ? questionsRes.json() : [],
        progressRes.ok ? progressRes.json() : [],
        resultsRes.ok ? resultsRes.json() : [],
      ]);

      const mySubjects = allSubjects.filter((s) => String(s.studentId) === String(studentId));
      const mySubjectMap = new Map(mySubjects.map((s) => [s.id, s]));

      const myProgressMap = new Map(
        allProgress
          .filter((p) => String(p.studentId) === String(studentId))
          .map((p) => [p.topicId, p]),
      );

      const myTopics = allTopics
        .filter((t) => mySubjectMap.has(t.subjectId))
        .sort((a, b) => (a.topicOrder ?? 0) - (b.topicOrder ?? 0))
        .map((t, index) => {
          const subject = mySubjectMap.get(t.subjectId);
          const prog = myProgressMap.get(t.id);
          return {
            ...t,
            title: t.topicName,
            subject: subject?.subjectName || 'Subject',
            order: t.topicOrder ?? index + 1,
            score: Math.round(prog?.masteryScore ?? 0),
            status: prog?.status || 'NOT_STARTED',
          };
        });

      const myTopicMap = new Map(myTopics.map((t) => [t.id, t]));
      const myResults = allResults.filter((r) => String(r.studentId) === String(studentId));

      const questionCountByAssessment = allQuestions.reduce((acc, q) => {
        acc[q.assessmentId] = (acc[q.assessmentId] || 0) + 1;
        return acc;
      }, {});

      const bestScoreByAssessment = myResults.reduce((acc, r) => {
        const current = acc[r.assessmentId];
        if (current == null || r.score > current) {
          acc[r.assessmentId] = Math.round(r.score);
        }
        return acc;
      }, {});

      const myAssessments = allAssessments
        .filter((a) => myTopicMap.has(a.topicId))
        .map((a) => {
          const topic = myTopicMap.get(a.topicId);
          return {
            ...a,
            subjectId: topic?.subjectId ?? null,
            subject: topic?.subject || 'Subject',
            topic: topic?.title || 'Topic',
            questions: questionCountByAssessment[a.id] || 0,
            score: bestScoreByAssessment[a.id] ?? null,
          };
        });

      setSubjects(mySubjects);
      setTopics(myTopics);
      setAssessments(myAssessments);
      setResults(myResults);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    }
  }, [studentId]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) loadDashboardData();
    });
    return () => {
      active = false;
    };
  }, [loadDashboardData]);

  const onNavigate = (page) => setActivePage(page);

  const handleStartQuiz = (assessmentId = null) => {
    if (typeof assessmentId === 'number' || typeof assessmentId === 'string') {
      setActiveAssessmentId(assessmentId);
    }
    onNavigate('Quiz');
  };

  let pageContent;
  switch (activePage) {
    case 'Subjects':
      pageContent = (
        <SubjectsPage
          onStartQuiz={handleStartQuiz}
          onDataChanged={loadDashboardData}
        />
      );
      break;
    case 'Assessments':
      pageContent = (
        <AssessmentsPage
          subjects={subjects}
          assessments={assessments}
          topics={topics}
          onStartQuiz={handleStartQuiz}
          onNavigate={onNavigate}
          onDataChanged={loadDashboardData}
        />
      );
      break;
    case 'Topics':
      pageContent = (
        <TopicsPage
          onOpenMaterials={(topicId) => {
            setMaterialsTopicId(topicId);
            onNavigate('Materials');
          }}
          onDataChanged={loadDashboardData}
        />
      );
      break;
    case 'Quiz':
      pageContent = (
        <QuizPage
          assessments={assessments}
          selectedAssessmentId={activeAssessmentId}
          onSelectAssessment={setActiveAssessmentId}
          onQuizSubmitted={loadDashboardData}
          onNavigate={onNavigate}
        />
      );
      break;
    case 'Progress':
      pageContent = <ProgressPage topics={topics} onNavigate={onNavigate} />;
      break;
    case 'Materials':
      pageContent = (
        <MaterialsPage
          initialTopicId={materialsTopicId}
          onStartQuiz={handleStartQuiz}
          onDataChanged={loadDashboardData}
        />
      );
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
          subjects={subjects}
          assessments={assessments}
          topics={topics}
          hasResults={results.length > 0}
          onNavigate={onNavigate}
        />
      );
  }

  return (
    <div className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <div className="dashboard-brand">
          <span className="dashboard-brand-icon" aria-hidden="true">📖</span>
          <span>Recallo</span>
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
          <span className="preview-label"><span aria-hidden="true">●</span> Learning dashboard</span>
        </header>
        <div className="dashboard-content">{pageContent}</div>
      </main>
    </div>
  );
}