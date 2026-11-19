import DashboardPageHeading from './DashboardPageHeading';

export default function AccountPage({ user }) {
  return (
    <>
      <DashboardPageHeading
        eyebrow="PERSONAL INFORMATION"
        title="Account"
        description="Your account details and sign-in information."
      />
      <section className="content-card account-card">
        <div className="section-heading">
          <div>
            <p className="eyebrow">YOUR DETAILS</p>
            <h2>Profile information</h2>
          </div>
          <span className="quiet-action">Edit account</span>
        </div>
        <div className="account-details">
          <div><span>Full name</span><strong>{user?.fullName || 'Student Name'}</strong></div>
          <div><span>Email address</span><strong>{user?.email || 'student@example.com'}</strong></div>
          <div><span>Password</span><strong className="password-mask">••••••••••</strong></div>
        </div>
        <p className="section-footnote">For account help, contact your course administrator.</p>
      </section>
    </>
  );
}
