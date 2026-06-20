import { useEffect, useState } from 'react';
import { studentApi } from '../../api/index.js';
import { Card, Spinner, EmptyState, StatusBadge, Pagination } from '../../components/common.jsx';

export default function AdminStudents() {
  const [data, setData] = useState(null);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const load = (p = 1, query = q) => studentApi.list({ page: p, limit: 15, q: query || undefined })
    .then((r) => { setData(r.data); setPage(p); });
  useEffect(() => { load(1, ''); }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Students</h1>
      <div className="flex gap-2">
        <input className="input max-w-sm" value={q} onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && load(1)} placeholder="Search name or email…" />
        <button className="btn-primary" onClick={() => load(1)}>Search</button>
      </div>

      {!data ? <Spinner /> : data.items.length === 0 ? <EmptyState title="No students found" /> : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-left text-gray-500">
                <tr><th className="py-2">Name</th><th>Branch</th><th>Batch</th><th>CGPA</th><th>Backlogs</th><th>Status</th></tr>
              </thead>
              <tbody>
                {data.items.map((s) => (
                  <tr key={s._id} className="border-t border-gray-100">
                    <td className="py-2">
                      <p className="font-medium text-gray-800">{s.user?.name}</p>
                      <p className="text-xs text-gray-400">{s.user?.email}</p>
                    </td>
                    <td>{s.branch || '—'}</td><td>{s.batch || '—'}</td>
                    <td>{s.cgpa}</td><td>{s.activeBacklogs}</td>
                    <td><StatusBadge status={s.placementStatus} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={page} pages={data.pagination?.pages} onChange={(p) => load(p)} />
        </Card>
      )}
    </div>
  );
}
