// Applicants list + status management for a drive. Shared by company and admin.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { applicationApi, aiApi } from '../../api/index.js';
import { Spinner, EmptyState, StatusBadge } from '../../components/common.jsx';

const NEXT = {
  applied: ['shortlisted', 'rejected'],
  shortlisted: ['interview', 'rejected'],
  interview: ['selected', 'rejected'],
  selected: [], rejected: ['applied'],
};

export default function ApplicantsPanel({ driveId, aiEnabled }) {
  const [apps, setApps] = useState(null);
  const [ranking, setRanking] = useState(false);

  const load = () => applicationApi.forDrive(driveId, { limit: 100 }).then((r) => setApps(r.data.items));
  useEffect(() => { load(); }, [driveId]);

  async function setStatus(id, status) {
    try { await applicationApi.updateStatus(id, status); toast.success(`Marked ${status}`); load(); }
    catch (err) { toast.error(err.message); }
  }
  async function rank() {
    setRanking(true);
    try { await aiApi.rankApplicants(driveId); toast.success('AI ranking applied (advisory)'); load(); }
    catch (err) { toast.error(err.message); }
    finally { setRanking(false); }
  }

  if (!apps) return <Spinner />;
  if (apps.length === 0) return <EmptyState title="No applicants yet" />;

  return (
    <div className="space-y-3">
      {aiEnabled && (
        <div className="flex justify-end">
          <button className="btn-ghost" onClick={rank} disabled={ranking}>
            {ranking ? 'Ranking…' : '✨ AI rank applicants (advisory)'}
          </button>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-gray-500">
            <tr>
              <th className="py-2">Candidate</th><th>Branch</th><th>CGPA</th>
              {aiEnabled && <th>AI fit</th>}
              <th>Status</th><th>Action</th>
            </tr>
          </thead>
          <tbody>
            {apps.map((a) => (
              <tr key={a._id} className="border-t border-gray-100">
                <td className="py-2">
                  <p className="font-medium text-gray-800">{a.student?.user?.name}</p>
                  <p className="text-xs text-gray-400">{a.student?.user?.email}</p>
                </td>
                <td>{a.student?.branch}</td>
                <td>{a.student?.cgpa}</td>
                {aiEnabled && (
                  <td>{a.aiMatchScore != null ? (
                    <span title={a.aiSummary} className="font-medium text-brand-700">{a.aiMatchScore}</span>
                  ) : '—'}</td>
                )}
                <td><StatusBadge status={a.status} /></td>
                <td>
                  <div className="flex gap-1">
                    {(NEXT[a.status] || []).map((s) => (
                      <button key={s} onClick={() => setStatus(a._id, s)}
                        className={`rounded px-2 py-1 text-xs ${s === 'rejected' ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-700'} hover:opacity-80`}>
                        {s}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
