import SubmissionForm from '../components/SubmissionForm';

export default function SubmitPage() {
  return (
    <main className="page-container" style={{ maxWidth: '600px' }}>
      <header className="page-header">
        <h1 className="page-title">Submit Feedback</h1>
        <p className="page-subtitle">
          Have a query, complaint, or suggestion for the Prefectorial Council?
          Let us know below.
        </p>
      </header>

      <SubmissionForm />
    </main>
  );
}
