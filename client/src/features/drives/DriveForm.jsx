// Shared drive create/edit form. Used by company and admin. Includes optional
// AI JD generation (when enabled). `companies` prop (admin only) lets admin pick the company.
import { useState } from 'react';
import toast from 'react-hot-toast';
import { driveApi, aiApi } from '../../api/index.js';

const empty = {
  title: '', role: '', description: '', location: '', jobType: 'full_time', ctc: '',
  minCgpa: '', maxBacklogs: 0, allowedBranches: '', allowedBatches: '',
  applicationDeadline: '', rounds: '', company: '',
};

export default function DriveForm({ initial, companies, aiEnabled, onSaved, onCancel }) {
  const [f, setF] = useState(initial ? toForm(initial) : empty);
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [bullets, setBullets] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title: f.title, role: f.role, description: f.description, location: f.location,
        jobType: f.jobType, ctc: f.ctc ? Number(f.ctc) : 0,
        applicationDeadline: f.applicationDeadline,
        eligibility: {
          minCgpa: f.minCgpa ? Number(f.minCgpa) : 0,
          maxBacklogs: f.maxBacklogs ? Number(f.maxBacklogs) : 0,
          allowedBranches: splitList(f.allowedBranches),
          allowedBatches: splitList(f.allowedBatches).map(Number).filter(Boolean),
        },
        rounds: splitList(f.rounds, '\n').map((name, i) => ({ name, order: i + 1 })),
      };
      if (companies) payload.company = f.company;
      if (initial) await driveApi.update(initial._id, payload);
      else await driveApi.create(payload);
      toast.success(initial ? 'Drive updated' : 'Drive created');
      onSaved();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  async function genJD() {
    if (!bullets.trim()) return toast.error('Add a few bullet points first');
    setAiBusy(true);
    try {
      const r = await aiApi.generateJD({ bullets, company: f.company, role: f.role, ctc: f.ctc });
      const jd = r.data;
      const text = [jd.summary, '', 'Responsibilities:', ...(jd.responsibilities || []).map((x) => `• ${x}`),
        '', 'Requirements:', ...(jd.requirements || []).map((x) => `• ${x}`)].join('\n');
      setF((cur) => ({ ...cur, title: cur.title || jd.title, description: text }));
      toast.success('Draft JD inserted — edit as needed');
    } catch (err) { toast.error(err.message); }
    finally { setAiBusy(false); }
  }

  return (
    <form onSubmit={save} className="space-y-3">
      {companies && (
        <Row label="Company">
          <select className="input" value={f.company} onChange={set('company')} required>
            <option value="">Select…</option>
            {companies.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
          </select>
        </Row>
      )}
      <div className="grid grid-cols-2 gap-3">
        <Row label="Title"><input className="input" value={f.title} onChange={set('title')} required /></Row>
        <Row label="Role"><input className="input" value={f.role} onChange={set('role')} /></Row>
        <Row label="CTC (LPA)"><input className="input" type="number" value={f.ctc} onChange={set('ctc')} /></Row>
        <Row label="Job type">
          <select className="input" value={f.jobType} onChange={set('jobType')}>
            <option value="full_time">Full time</option>
            <option value="internship">Internship</option>
            <option value="internship_ppo">Internship + PPO</option>
          </select>
        </Row>
        <Row label="Location"><input className="input" value={f.location} onChange={set('location')} /></Row>
        <Row label="Deadline"><input className="input" type="date" value={f.applicationDeadline} onChange={set('applicationDeadline')} required /></Row>
      </div>

      {aiEnabled && (
        <div className="rounded-lg border border-brand-200 bg-brand-50 p-3">
          <p className="mb-1 text-sm font-medium">✨ Generate JD from bullet points</p>
          <textarea className="input" rows={2} value={bullets} onChange={(e) => setBullets(e.target.value)} placeholder="e.g. build REST APIs; strong DSA; React preferred" />
          <button type="button" className="btn-ghost mt-2" onClick={genJD} disabled={aiBusy}>{aiBusy ? 'Drafting…' : 'Draft description'}</button>
        </div>
      )}

      <Row label="Description"><textarea className="input" rows={5} value={f.description} onChange={set('description')} /></Row>

      <p className="text-sm font-medium text-gray-700">Eligibility</p>
      <div className="grid grid-cols-2 gap-3">
        <Row label="Min CGPA"><input className="input" type="number" step="0.1" value={f.minCgpa} onChange={set('minCgpa')} /></Row>
        <Row label="Max backlogs"><input className="input" type="number" value={f.maxBacklogs} onChange={set('maxBacklogs')} /></Row>
        <Row label="Allowed branches (comma)"><input className="input" value={f.allowedBranches} onChange={set('allowedBranches')} placeholder="CSE, IT" /></Row>
        <Row label="Allowed batches (comma)"><input className="input" value={f.allowedBatches} onChange={set('allowedBatches')} placeholder="2026" /></Row>
      </div>
      <Row label="Rounds (one per line)"><textarea className="input" rows={3} value={f.rounds} onChange={set('rounds')} placeholder={'Online Test\nTechnical\nHR'} /></Row>

      <div className="flex justify-end gap-2 pt-2">
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
        <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save drive'}</button>
      </div>
    </form>
  );
}

const Row = ({ label, children }) => (
  <div><label className="label">{label}</label>{children}</div>
);
const splitList = (s, sep = ',') => (s || '').split(sep).map((x) => x.trim()).filter(Boolean);

function toForm(d) {
  return {
    title: d.title, role: d.role || '', description: d.description || '', location: d.location || '',
    jobType: d.jobType, ctc: d.ctc || '',
    minCgpa: d.eligibility?.minCgpa ?? '', maxBacklogs: d.eligibility?.maxBacklogs ?? 0,
    allowedBranches: (d.eligibility?.allowedBranches || []).join(', '),
    allowedBatches: (d.eligibility?.allowedBatches || []).join(', '),
    applicationDeadline: d.applicationDeadline ? d.applicationDeadline.slice(0, 10) : '',
    rounds: (d.rounds || []).map((r) => r.name).join('\n'),
    company: d.company?._id || d.company || '',
  };
}
