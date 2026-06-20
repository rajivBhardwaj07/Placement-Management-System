import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/index.js';
import { StatCard, Card, Spinner, StatusBadge } from '../../components/common.jsx';

export default function CompanyDashboard() {
  const [data, setData] = useState(null);
  useEffect(() => { adminApi.companyDashboard().then((r) => setData(r.data)).catch(() => setData({})); }, []);
  if (!data) return <Spinner />;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">{data.company?.name || 'Company'} Dashboard</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Drives posted" value={data.drives ?? 0} />
        <StatCard label="Open drives" value={data.openDrives ?? 0} />
        <StatCard label="Total applicants" value={data.totalApplicants ?? 0} />
        <StatCard label="Selected" value={data.selected ?? 0} />
      </div>
      <Card title="Applicants by status">
        {!data.applicationsByStatus?.length ? <p className="text-sm text-gray-500">No applicants yet.</p> : (
          <div className="flex flex-wrap gap-3">
            {data.applicationsByStatus.map((s) => (
              <div key={s.status} className="flex items-center gap-2 rounded-lg border border-gray-200 px-4 py-2">
                <StatusBadge status={s.status} /> <span className="font-semibold">{s.count}</span>
              </div>
            ))}
          </div>
        )}
      </Card>
      <Link to="/company/drives" className="btn-primary inline-block">Manage drives →</Link>
    </div>
  );
}
