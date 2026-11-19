import DashboardPageHeading from './DashboardPageHeading';

export default function SocialsPage() {
  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR COMMUNITY"
        title="Socials"
        description="Collaborate with your peers and section mates in Section G01."
      />
      <section className="content-card simple-page-card">
        <span className="summary-icon lavender" aria-hidden="true">💬</span>
        <div>
          <h2>Study together</h2>
          <p className="page-description">Connect with your classmates and share learning tips.</p>
        </div>
      </section>
    </>
  );
}
