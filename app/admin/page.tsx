import AdminDashboard from '../components/AdminDashboard';

export default function AdminPage() {
  return (
    <main className="page-container">
      <header className="page-header">
        <h1 className="page-title">Admin Dashboard</h1>
        <p className="page-subtitle">
          View feedback and suggestions from students.
        </p>
      </header>

      <AdminDashboard />
    </main>
  );
}
