import { Link, NavLink, Route, Routes } from 'react-router';
import EmptyState from './components/EmptyState.jsx';
import PageHeader from './components/PageHeader.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Rules from './pages/Rules.jsx';
import RuleDetail from './pages/RuleDetail.jsx';
import RuleEdit from './pages/RuleEdit.jsx';
import Alerts from './pages/Alerts.jsx';
import AlertEdit from './pages/AlertEdit.jsx';

export default function App() {
  return (
    <>
      <a className="skip-link" href="#content">
        Skip to content
      </a>

      <header className="site-header">
        <div className="site-header-inner">
          <Link to="/" className="brand">
            {/* A noisy line that becomes a clean one. */}
            <svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true">
              <path
                d="M1 12l3-8 3 16 3-13 3 9 3-7 2 3h25"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            </svg>
            NoiseCut
          </Link>
          <nav aria-label="Main">
            <NavLink to="/" end>
              Dashboard
            </NavLink>
            <NavLink to="/rules">Rules</NavLink>
            <NavLink to="/alerts">Alerts</NavLink>
          </nav>
        </div>
      </header>

      <main id="content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/rules" element={<Rules />} />
          <Route path="/rules/new" element={<RuleEdit />} />
          <Route path="/rules/:id" element={<RuleDetail />} />
          <Route path="/rules/:id/edit" element={<RuleEdit />} />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/alerts/new" element={<AlertEdit />} />
          <Route path="/alerts/:id" element={<AlertEdit />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>
    </>
  );
}

function NotFound() {
  return (
    <>
      <PageHeader title="Page not found" />
      <EmptyState title="There is no page at this address">
        <Link to="/">Go to the dashboard</Link>
      </EmptyState>
    </>
  );
}
