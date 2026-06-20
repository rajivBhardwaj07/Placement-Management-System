import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { driveApi, aiApi } from '../../api/index.js';
import { Card, Spinner, EmptyState, StatusBadge, Modal } from '../../components/common.jsx';
import DriveForm from '../drives/DriveForm.jsx';
import ApplicantsPanel from '../applications/ApplicantsPanel.jsx';

export default function CompanyDrives() {
  const [drives, setDrives] = useState(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [editing, setEditing] = useState(null);   // drive obj or 'new'
  const [viewing, setViewing] = useState(null);    // drive id for applicants

  const load = () => driveApi.list({ limit: 100 }).then((r) => setDrives(r.data.items));
  useEffect(() => { load(); aiApi.status().then((r) => setAiEnabled(r.data.enabled)).catch(() => {}); }, []);

  async function remove(id) {
    if (!confirm('Delete this drive?')) return;
    try { await driveApi.remove(id); toast.success('Done'); load(); }
    catch (err) { toast.error(err.message); }
  }

  if (!drives) return <Spinner />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">My Drives</h1>
        <button className="btn-primary" onClick={() => setEditing('new')}>+ New drive</button>
      </div>

      {drives.length === 0 ? <EmptyState title="No drives yet" hint="Create your first drive to start receiving applications." /> : (
        <div className="grid gap-4 md:grid-cols-2">
          {drives.map((d) => (
            <Card key={d._id}>
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-semibold text-gray-800">{d.title}</h3>
                  <p className="text-sm text-gray-500">{d.role} · {d.ctc ? `${d.ctc} LPA` : ''}</p>
                </div>
                <StatusBadge status={d.status} />
              </div>
              <p className="mt-2 text-xs text-gray-400">Deadline {new Date(d.applicationDeadline).toLocaleDateString()}</p>
              <div className="mt-3 flex gap-2">
                <button className="btn-ghost" onClick={() => setViewing(d._id)}>Applicants</button>
                <button className="btn-ghost" onClick={() => setEditing(d)}>Edit</button>
                <button className="text-sm text-red-600 hover:underline" onClick={() => remove(d._id)}>Delete</button>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={!!editing} onClose={() => setEditing(null)} title={editing === 'new' ? 'New drive' : 'Edit drive'} wide>
        {editing && (
          <DriveForm
            initial={editing === 'new' ? null : editing}
            aiEnabled={aiEnabled}
            onSaved={() => { setEditing(null); load(); }}
            onCancel={() => setEditing(null)}
          />
        )}
      </Modal>

      <Modal open={!!viewing} onClose={() => setViewing(null)} title="Applicants" wide>
        {viewing && <ApplicantsPanel driveId={viewing} aiEnabled={aiEnabled} />}
      </Modal>
    </div>
  );
}
