import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { StatCard, Card, Spinner, StatusBadge } from '../../components/common.jsx';

export default function StudentDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { adminApi.studentDashboard().then((r) => setData(r.data)).catch(() => setData({})); }, []);
  if (!data) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Placement status" value={<StatusBadge status={data.placementStatus} />} />
        <StatCard label="CGPA" value={data.cgpa ?? '—'} />
        <StatCard label="Applications" value={data.totalApplications ?? 0} />
        <StatCard label="Resume score" value={data.resumeScore ?? '—'} sub={data.resumeUploaded ? 'Resume uploaded' : 'No resume yet'} />
      </div>

      <Card title="Application pipeline">
        {(!data.applicationsByStatus || !data.applicationsByStatus.length) ? (
          <p className="text-sm text-gray-500">No applications yet. Browse <Link to="/student/drives" className="text-brand-600">eligible drives</Link>.</p>
        ) : (
          <div className="flex flex-wrap gap-3">
            {data.applicationsByStatus.map((s) => (
              <div key={s.status} className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2">
                <StatusBadge status={s.status} /> <span className="font-semibold">{s.count}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Link to="/student/profile" className="card hover:border-brand-300">📄 Update profile & resume</Link>
        <Link to="/student/drives" className="card hover:border-brand-300">🎯 Browse eligible drives</Link>
        <Link to="/student/ai" className="card hover:border-brand-300">✨ AI tools (resume, prep)</Link>
      </div>
    </div>
  );
}
