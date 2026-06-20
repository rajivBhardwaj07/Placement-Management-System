import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { driveApi, applicationApi, aiApi } from '../../api/index.js';
import { Card, Spinner, EmptyState, StatusBadge, Modal, Pagination } from '../../components/common.jsx';

export default function StudentDrives() {
  const [data, setData] = useState(null);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const load = (p = 1) => driveApi.list({ page: p, limit: 9 }).then((r) => { setData(r.data); setPage(p); });
  useEffect(() => { load(1); }, []);

  if (!data) return <Spinner />;
  const drives = data.items || [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Eligible Drives</h1>
        <p className="text-sm text-gray-500">Only drives you are eligible for are shown.</p>
      </div>

      {drives.length === 0 ? (
        <EmptyState title="No eligible drives right now" hint="Keep your profile updated — new drives appear as they open." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {drives.map((d) => (
            <button key={d._id} onClick={() => setSelected(d._id)} className="card text-left hover:border-brand-300">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">{d.title}</h3>
                {d.applicationStatus && <StatusBadge status={d.applicationStatus} />}
              </div>
              <p className="text-sm text-gray-500">{d.company?.name}</p>
              <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-600">
                <span className="rounded bg-gray-100 px-2 py-0.5">{d.role || d.jobType}</span>
                {d.ctc > 0 && <span className="rounded bg-green-50 px-2 py-0.5 text-green-700">{d.ctc} LPA</span>}
                {d.location && <span className="rounded bg-gray-100 px-2 py-0.5">{d.location}</span>}
              </div>
              <p className="mt-2 text-xs text-gray-400">Apply by {new Date(d.applicationDeadline).toLocaleDateString()}</p>
            </button>
          ))}
        </div>
      )}
      <Pagination page={page} pages={data.pagination?.pages} onChange={load} />

      <DriveDetailModal driveId={selected} onClose={() => setSelected(null)} onApplied={() => load(page)} />
    </div>
  );
}

function DriveDetailModal({ driveId, onClose, onApplied }) {
  const [drive, setDrive] = useState(null);
  const [busy, setBusy] = useState('');
  const [cover, setCover] = useState('');
  const [aiEnabled, setAiEnabled] = useState(false);

  useEffect(() => {
    if (!driveId) { setDrive(null); setCover(''); return; }
    driveApi.get(driveId).then((r) => setDrive(r.data));
    aiApi.status().then((r) => setAiEnabled(r.data.enabled)).catch(() => {});
  }, [driveId]);

  async function apply() {
    setBusy('apply');
    try {
      await applicationApi.apply(driveId);
      toast.success('Application submitted');
      onApplied();
      onClose();
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  }

  async function genCover() {
    setBusy('cover');
    try {
      const r = await aiApi.coverLetter(driveId);
      setCover(r.data.coverLetter);
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  }

  return (
    <Modal open={!!driveId} onClose={onClose} title={drive?.title || 'Drive'} wide>
      {!drive ? <Spinner /> : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-gray-600">{drive.company?.name} · {drive.role}</p>
            {drive.applicationStatus && <StatusBadge status={drive.applicationStatus} />}
          </div>
          <div className="flex flex-wrap gap-2 text-sm">
            {drive.ctc > 0 && <span className="rounded bg-green-50 px-2 py-1 text-green-700">{drive.ctc} LPA</span>}
            {drive.location && <span className="rounded bg-gray-100 px-2 py-1">{drive.location}</span>}
            <span className="rounded bg-gray-100 px-2 py-1">Deadline {new Date(drive.applicationDeadline).toLocaleDateString()}</span>
          </div>

          <p className="whitespace-pre-wrap text-sm text-gray-700">{drive.description}</p>

          <div className="rounded-lg bg-gray-50 p-3 text-sm">
            <p className="font-medium">Eligibility</p>
            <p className="text-gray-600">Min CGPA {drive.eligibility?.minCgpa} · Max backlogs {drive.eligibility?.maxBacklogs}
              {drive.eligibility?.allowedBranches?.length ? ` · Branches: ${drive.eligibility.allowedBranches.join(', ')}` : ' · All branches'}</p>
            {drive.eligibilityCheck && (
              <p className={`mt-1 font-medium ${drive.eligibilityCheck.eligible ? 'text-green-700' : 'text-red-600'}`}>
                {drive.eligibilityCheck.eligible ? '✓ You are eligible' : `✗ ${drive.eligibilityCheck.reasons.join('; ')}`}
              </p>
            )}
          </div>

          {drive.rounds?.length > 0 && (
            <div className="text-sm">
              <p className="font-medium">Rounds</p>
              <ol className="ml-4 list-decimal text-gray-600">{drive.rounds.map((r) => <li key={r._id}>{r.name}</li>)}</ol>
            </div>
          )}

          {cover && (
            <div className="rounded-lg border border-brand-200 bg-brand-50 p-3 text-sm">
              <p className="mb-1 font-medium">AI draft cover letter (review & edit before use)</p>
              <p className="whitespace-pre-wrap text-gray-700">{cover}</p>
            </div>
          )}

          <div className="flex justify-end gap-2">
            {aiEnabled && (
              <button className="btn-ghost" onClick={genCover} disabled={busy === 'cover'}>
                {busy === 'cover' ? 'Drafting…' : '✨ Draft cover letter'}
              </button>
            )}
            {drive.applicationStatus ? (
              <span className="self-center text-sm text-gray-500">Already applied — <StatusBadge status={drive.applicationStatus} /></span>
            ) : (
              <button className="btn-primary" onClick={apply}
                disabled={busy === 'apply' || (drive.eligibilityCheck && !drive.eligibilityCheck.eligible)}>
                {busy === 'apply' ? 'Applying…' : 'Apply now'}
              </button>
            )}
          </div>
        </div>
      )}
    </Modal>
  );
}
