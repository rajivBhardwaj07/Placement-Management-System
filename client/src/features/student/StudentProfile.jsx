import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { studentApi, aiApi } from '../../api/index.js';
import { Card, Spinner, Modal } from '../../components/common.jsx';

export default function StudentProfile() {
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [parsed, setParsed] = useState(null);
  const [busy, setBusy] = useState('');

  useEffect(() => {
    studentApi.getMe().then((r) => { setProfile(r.data); setForm(flatten(r.data)); });
    aiApi.status().then((r) => setAiEnabled(r.data.enabled)).catch(() => {});
  }, []);

  if (!profile) return <Spinner />;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        rollNumber: form.rollNumber, phone: form.phone, branch: form.branch,
        batch: form.batch ? Number(form.batch) : undefined,
        cgpa: form.cgpa ? Number(form.cgpa) : undefined,
        activeBacklogs: form.activeBacklogs ? Number(form.activeBacklogs) : 0,
        skills: (form.skills || '').split(',').map((s) => s.trim()).filter(Boolean),
        links: { github: form.github, linkedin: form.linkedin, portfolio: form.portfolio },
      };
      const r = await studentApi.updateMe(payload);
      setProfile(r.data);
      toast.success('Profile saved');
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  }

  async function onResume(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy('upload');
    try {
      await studentApi.uploadResume(file);
      const r = await studentApi.getMe();
      setProfile(r.data);
      toast.success('Resume uploaded');
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  }

  async function aiParse() {
    setBusy('parse');
    try {
      const r = await aiApi.parseResume();
      setParsed(r.data);
    } catch (err) { toast.error(err.message); }
    finally { setBusy(''); }
  }

  async function applyParsed() {
    try {
      const r = await aiApi.applyParsed(parsed);
      setProfile(r.data); setForm(flatten(r.data)); setParsed(null);
      toast.success('Applied parsed fields — review and save');
    } catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>

      <Card title="Resume">
        <div className="flex flex-wrap items-center gap-3">
          {profile.resumeUrl
            ? <a href={profile.resumeUrl} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">View current resume (PDF)</a>
            : <span className="text-sm text-gray-500">No resume uploaded.</span>}
          <label className="btn-ghost cursor-pointer">
            {busy === 'upload' ? 'Uploading…' : 'Upload PDF'}
            <input type="file" accept="application/pdf" className="hidden" onChange={onResume} />
          </label>
          {aiEnabled && profile.resumeUrl && (
            <button className="btn-primary" onClick={aiParse} disabled={busy === 'parse'}>
              {busy === 'parse' ? 'Parsing…' : '✨ Auto-fill from resume'}
            </button>
          )}
        </div>
        {!aiEnabled && <p className="mt-2 text-xs text-gray-400">AI auto-fill is disabled (no API key configured).</p>}
      </Card>

      <Card title="Academic & personal details">
        <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
          <Field label="Roll number" v={form.rollNumber} on={set('rollNumber')} />
          <Field label="Phone" v={form.phone} on={set('phone')} />
          <Field label="Branch" v={form.branch} on={set('branch')} />
          <Field label="Graduation year" type="number" v={form.batch} on={set('batch')} />
          <Field label="CGPA" type="number" step="0.01" v={form.cgpa} on={set('cgpa')} />
          <Field label="Active backlogs" type="number" v={form.activeBacklogs} on={set('activeBacklogs')} />
          <div className="sm:col-span-2">
            <label className="label">Skills (comma separated)</label>
            <input className="input" value={form.skills} onChange={set('skills')} />
          </div>
          <Field label="GitHub" v={form.github} on={set('github')} />
          <Field label="LinkedIn" v={form.linkedin} on={set('linkedin')} />
          <Field label="Portfolio" v={form.portfolio} on={set('portfolio')} />
          <div className="sm:col-span-2">
            <button className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save profile'}</button>
          </div>
        </form>
      </Card>

      <Modal open={!!parsed} onClose={() => setParsed(null)} title="Review parsed resume" wide>
        <p className="mb-3 text-sm text-gray-500">AI extracted the following. Review, then apply to your profile (you can still edit and save).</p>
        <pre className="max-h-80 overflow-auto rounded-lg bg-gray-50 p-3 text-xs">{JSON.stringify(parsed, null, 2)}</pre>
        <div className="mt-4 flex justify-end gap-2">
          <button className="btn-ghost" onClick={() => setParsed(null)}>Discard</button>
          <button className="btn-primary" onClick={applyParsed}>Apply to profile</button>
        </div>
      </Modal>
    </div>
  );
}

function Field({ label, v, on, type = 'text', step }) {
  return (
    <div>
      <label className="label">{label}</label>
      <input className="input" type={type} step={step} value={v ?? ''} onChange={on} />
    </div>
  );
}

function flatten(p) {
  return {
    rollNumber: p.rollNumber, phone: p.phone, branch: p.branch, batch: p.batch,
    cgpa: p.cgpa, activeBacklogs: p.activeBacklogs,
    skills: (p.skills || []).join(', '),
    github: p.links?.github, linkedin: p.links?.linkedin, portfolio: p.links?.portfolio,
  };
}
