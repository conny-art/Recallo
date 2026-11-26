import DashboardPageHeading from './DashboardPageHeading';

export default function TopicsPage({ subjects }) {
  return (
    <>
      <DashboardPageHeading
        eyebrow="SYLLABUS ORGANIZATION"
        title="Topics"
        description="Browse each subject's topics in lesson order."
      />
      {subjects.map((subject) => (
        <section className="content-card" key={subject.code}>
          <div className="section-heading">
            <div>
              <p className="eyebrow">{subject.code}</p>
              <h2>{subject.name}</h2>
            </div>
            <span className="quiet-action">{subject.topics.length} topics</span>
          </div>
          <div className="topic-list">
            {subject.topics.map((topic, index) => (
              <article className="topic-item" key={topic.title}>
                <span className="topic-order">{index + 1}</span>
                <div className="topic-details">
                  <h3>{topic.title}</h3>
                  <p>{topic.description}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
