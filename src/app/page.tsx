import Link from 'next/link';
import './home.css';

export default function Home() {
  return (
    <main className="container home-main">
      <header className="home-header">
        <h1>Psychometric Practice</h1>
        <p>Improve your speed and accuracy for the Kraepelin & Pauli tests.</p>
      </header>

      <div className="card-grid">
        <Link href="/test?mode=kraepelin" className="card test-card">
          <h2>Kraepelin Test</h2>
          <p>Bottom-to-top addition. Fast paced. Columns switch automatically every set interval (e.g., 30s).</p>
          <span className="btn-primary">Start Practice</span>
        </Link>

        <Link href="/test?mode=pauli" className="card test-card">
          <h2>Pauli Test</h2>
          <p>Top-to-bottom addition. Endurance focused. Continuous flow with interval markers.</p>
          <span className="btn-primary">Start Practice</span>
        </Link>
      </div>

      <div className="dashboard-link-container">
        <Link href="/dashboard" className="card dashboard-card">
          <h2>📊 View Your Dashboard</h2>
          <p>Track your progress, speed, and accuracy history.</p>
        </Link>
      </div>
    </main>
  );
}
