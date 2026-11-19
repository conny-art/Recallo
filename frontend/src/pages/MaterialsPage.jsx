import DashboardPageHeading from './DashboardPageHeading';

export default function MaterialsPage({ materials }) {
  return (
    <>
      <DashboardPageHeading
        eyebrow="YOUR STUDY FILES"
        title="Learning materials"
        description="Find materials alongside the topics they support."
      />
      <section className="content-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">ORGANIZED BY TOPIC</p>
            <h2>Saved materials</h2>
          </div>
          <span className="quiet-action">＋ Add material</span>
        </div>
        <div className="material-list">
          {materials.map((material) => (
            <article className="material-item" key={material.title}>
              <span className="material-file-icon" aria-hidden="true">▤</span>
              <div>
                <h3>{material.title}</h3>
                <p>{material.topic}</p>
              </div>
              <span className="material-location">{material.location}</span>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
