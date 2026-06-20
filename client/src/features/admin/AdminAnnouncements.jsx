import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { announcementApi } from '../../api/index.js';
import { Card, Spinner, EmptyState, Modal } from '../../components/common.jsx';

export default function AdminAnnouncements() {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ title: '', body: '', targetBranches: '', targetBatches: '', pinned: false });

  const load = () => announcementApi.list({ limit: 100 }).then((r) => setItems(r.data.items));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  async function create(e) {
    e.preventDefault();
    try {
      await announcementApi.create({
        title: f.title, body: f.body, pinned: f.pinned,
        targetBranches: f.targetBranches.split(',').map((s) => s.trim()).filter(Boolean),
        targetBatches: f.targetBatches.split(',').map((s) => Number(s.trim())).filter(Boolean),
      });
      toast.success('Posted'); setOpen(false);
      setF({ title: '', body: '', targetBranches: '', targetBatches: '', pinned: false });
      load();
    } catch (err) { toast.error(err.message); }
  }
  async function remove(id) {
    if (!confirm('Delete announcement?')) return;
    try { await announcementApi.remove(id); load(); } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
        <button className="btn-primary" onClick={() => setOpen(true)}>+ New announcement</button>
      </div>

      {!items ? <Spinner /> : items.length === 0 ? <EmptyState title="No announcements" /> : items.map((a) => (
        <Card key={a._id}>
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2">
                {a.pinned && <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-700">Pinned</span>}
                <h3 className="font-semibold text-gray-800">{a.title}</h3>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{a.body}</p>
              <p className="mt-2 text-xs text-gray-400">
                {a.targetBranches?.length ? `Branches: ${a.targetBranches.join(', ')} · ` : 'All students · '}
                {new Date(a.createdAt).toLocaleString()}
              </p>
            </div>
            <button className="text-sm text-red-600 hover:underline" onClick={() => remove(a._id)}>Delete</button>
          </div>
        </Card>
      ))}

      <Modal open={open} onClose={() => setOpen(false)} title="New announcement">
        <form onSubmit={create} className="space-y-3">
          <div><label className="label">Title</label><input className="input" value={f.title} onChange={set('title')} required /></div>
          <div><label className="label">Body</label><textarea className="input" rows={4} value={f.body} onChange={set('body')} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Target branches (comma, blank=all)</label><input className="input" value={f.targetBranches} onChange={set('targetBranches')} /></div>
            <div><label className="label">Target batches (comma, blank=all)</label><input className="input" value={f.targetBatches} onChange={set('targetBatches')} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={f.pinned} onChange={set('pinned')} /> Pin to top</label>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary">Post</button></div>
        </form>
      </Modal>
    </div>
  );
}
