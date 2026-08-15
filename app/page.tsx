import DutyBoard from './components/DutyBoard';

export default function Home() {
  const currentDate = new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });

  return (
    <main className="page-container">
      <header className="page-header">
        <h1 className="page-title">Prefect Duty Assignments</h1>
        <div className="page-date">{currentDate}</div>
      </header>

      <DutyBoard />
    </main>
  );
}
