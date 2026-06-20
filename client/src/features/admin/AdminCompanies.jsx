import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { companyApi } from '../../api/index.js';
import { Card, Spinner, EmptyState, Modal } from '../../components/common.jsx';

export default function AdminCompanies() {
  const [items, setItems] = useState(null);
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({});

  const load = () => companyApi.list({ limit: 100 }).then((r) => setItems(r.data.items));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function create(e) {
    e.preventDefault();
    try {
      await companyApi.create({
        name: f.name, description: f.description, website: f.website,
        sectors: (f.sectors || '').split(',').map((s) => s.trim()).filter(Boolean),
        hrName: f.hrName, hrEmail: f.hrEmail,
        recruiterEmail: f.recruiterEmail || undefined, recruiterPassword: f.recruiterPassword || undefined,
      });
      toast.success('Company created'); setOpen(false); setF({}); load();
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-gray-900">Companies</h1>
        <button className="btn-primary" onClick={() => setOpen(true)}>+ Add company</button>
      </div>

      {!items ? <Spinner /> : items.length === 0 ? <EmptyState title="No companies yet" /> : (
        <div className="grid gap-4 md:grid-cols-3">
          {items.map((c) => (
            <Card key={c._id}>
              <h3 className="font-semibold text-gray-800">{c.name}</h3>
              <p className="text-xs text-gray-500">{(c.sectors || []).join(', ')}</p>
              <p className="mt-2 line-clamp-3 text-sm text-gray-600">{c.description}</p>
              {c.hrEmail && <p className="mt-2 text-xs text-gray-400">{c.hrEmail}</p>}
            </Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Add company">
        <form onSubmit={create} className="space-y-3">
          <div><label className="label">Name</label><input className="input" value={f.name || ''} onChange={set('name')} required /></div>
          <div><label className="label">Sectors (comma)</label><input className="input" value={f.sectors || ''} onChange={set('sectors')} /></div>
          <div><label className="label">Description</label><textarea className="input" rows={2} value={f.description || ''} onChange={set('description')} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">HR name</label><input className="input" value={f.hrName || ''} onChange={set('hrName')} /></div>
            <div><label className="label">HR email</label><input className="input" value={f.hrEmail || ''} onChange={set('hrEmail')} /></div>
          </div>
          <p className="text-xs font-medium text-gray-500">Optional recruiter login</p>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="label">Recruiter email</label><input className="input" value={f.recruiterEmail || ''} onChange={set('recruiterEmail')} /></div>
            <div><label className="label">Password</label><input className="input" type="password" value={f.recruiterPassword || ''} onChange={set('recruiterPassword')} /></div>
          </div>
          <div className="flex justify-end gap-2"><button type="button" className="btn-ghost" onClick={() => setOpen(false)}>Cancel</button><button className="btn-primary">Create</button></div>
        </form>
      </Modal>
    </div>
  );
}
