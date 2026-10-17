import RosterIntelligence from '../components/RosterIntelligence';

export default function IntelligencePage() {
  return (
    <main className="page-container intelligence-page">
      <header className="page-header intelligence-page-header">
        <h1 className="page-title">Roster Intelligence</h1>
        <p className="page-subtitle">
          Natural-language administrative analysis grounded in real roster and feedback data.
        </p>
      </header>

      <RosterIntelligence />
    </main>
  );
}
