import DashboardPageHeading from './DashboardPageHeading';

export default function NotesPage() {
  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR STUDY SPACE"
        title="Notes"
        description="Access your organized topic notes and generated quiz summaries."
      />
      <section className="content-card simple-page-card">
        <span className="summary-icon peach" aria-hidden="true">📓</span>
        <div>
          <h2>Topic notes</h2>
          <p className="page-description">Your notes and quiz summaries will be organized here.</p>
        </div>
      </section>
    </>
  );
}
