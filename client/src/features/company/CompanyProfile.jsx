import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { companyApi } from '../../api/index.js';
import { Card, Spinner } from '../../components/common.jsx';

export default function CompanyProfile() {
  const [company, setCompany] = useState(null);
  const [f, setF] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    companyApi.getMe().then((r) => {
      setCompany(r.data);
      setF({
        name: r.data.name, description: r.data.description, website: r.data.website,
        sectors: (r.data.sectors || []).join(', '), hrName: r.data.hrName, hrPhone: r.data.hrPhone,
      });
    });
  }, []);
  if (!company) return <Spinner />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      await companyApi.update(company._id, {
        name: f.name, description: f.description, website: f.website,
        sectors: (f.sectors || '').split(',').map((s) => s.trim()).filter(Boolean),
        hrName: f.hrName, hrPhone: f.hrPhone,
      });
      toast.success('Company profile saved');
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Company Profile</h1>
      <Card>
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Name</label><input className="input" value={f.name || ''} onChange={set('name')} /></div>
          <div className="sm:col-span-2"><label className="label">Description</label><textarea className="input" rows={3} value={f.description || ''} onChange={set('description')} /></div>
          <div><label className="label">Website</label><input className="input" value={f.website || ''} onChange={set('website')} /></div>
          <div><label className="label">Sectors (comma)</label><input className="input" value={f.sectors || ''} onChange={set('sectors')} /></div>
          <div><label className="label">HR name</label><input className="input" value={f.hrName || ''} onChange={set('hrName')} /></div>
          <div><label className="label">HR phone</label><input className="input" value={f.hrPhone || ''} onChange={set('hrPhone')} /></div>
          <div className="sm:col-span-2"><button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save'}</button></div>
        </form>
      </Card>
    </div>
  );
}
