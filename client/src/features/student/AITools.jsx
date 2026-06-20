import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { aiApi } from '../../api/index.js';
import { Card, EmptyState } from '../../components/common.jsx';

export default function AITools() {
  const [enabled, setEnabled] = useState(null);
  useEffect(() => { aiApi.status().then((r) => setEnabled(r.data.enabled)).catch(() => setEnabled(false)); }, []);

  if (enabled === false) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-gray-900">AI Tools</h1>
        <EmptyState title="AI features are disabled" hint="Set ANTHROPIC_API_KEY on the server and restart to enable. Core flows work without AI." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">AI Tools</h1>
      <p className="text-sm text-gray-500">Every suggestion below is AI-generated — review before relying on it.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <ResumeScore />
        <Recommendations />
        <InterviewPrep />
        <SkillGap />
      </div>
      <Chatbot />
    </div>
  );
}

function useAction() {
  const [loading, setLoading] = useState(false);
  const run = async (fn) => {
    setLoading(true);
    try { return await fn(); }
    catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };
  return [loading, run];
}

function ResumeScore() {
  const [role, setRole] = useState('Software Engineer');
  const [res, setRes] = useState(null);
  const [loading, run] = useAction();
  return (
    <Card title="Resume scorer">
      <div className="flex gap-2">
        <input className="input" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Target role" />
        <button className="btn-primary" disabled={loading} onClick={() => run(async () => setRes((await aiApi.scoreResume(role)).data))}>
          {loading ? '…' : 'Score'}
        </button>
      </div>
      {res && (
        <div className="mt-3 text-sm">
          <p className="text-2xl font-bold text-brand-700">{res.score}/100</p>
          {res.strengths && <List title="Strengths" items={res.strengths} />}
          {res.improvements && <List title="Improvements" items={res.improvements} />}
          {res.missingKeywords?.length > 0 && <List title="Missing keywords" items={res.missingKeywords} />}
        </div>
      )}
    </Card>
  );
}

function Recommendations() {
  const [res, setRes] = useState(null);
  const [loading, run] = useAction();
  return (
    <Card title="Smart drive recommendations">
      <button className="btn-primary" disabled={loading} onClick={() => run(async () => setRes((await aiApi.recommendations()).data.recommendations))}>
        {loading ? 'Ranking…' : 'Recommend drives for me'}
      </button>
      {res && (
        <div className="mt-3 space-y-2 text-sm">
          {res.length === 0 && <p className="text-gray-500">No eligible drives to rank.</p>}
          {res.map((r) => (
            <div key={r.driveId} className="rounded-lg border border-gray-200 p-2">
              <p className="font-medium">{r.drive?.title} <span className="text-brand-600">· {r.score}</span></p>
              <p className="text-gray-500">{r.why}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function InterviewPrep() {
  const [role, setRole] = useState('');
  const [company, setCompany] = useState('');
  const [res, setRes] = useState(null);
  const [loading, run] = useAction();
  return (
    <Card title="Interview prep">
      <div className="grid grid-cols-2 gap-2">
        <input className="input" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role" />
        <input className="input" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (optional)" />
      </div>
      <button className="btn-primary mt-2" disabled={loading || !role} onClick={() => run(async () => setRes((await aiApi.interviewPrep({ role, company })).data))}>
        {loading ? 'Generating…' : 'Generate questions'}
      </button>
      {res && (
        <div className="mt-3 space-y-1 text-sm">
          {res.questions?.map((q, i) => <p key={i}><span className="text-xs uppercase text-gray-400">{q.type}</span> {q.question}</p>)}
          {res.tips && <List title="Tips" items={res.tips} />}
        </div>
      )}
    </Card>
  );
}

function SkillGap() {
  const [role, setRole] = useState('');
  const [res, setRes] = useState(null);
  const [loading, run] = useAction();
  return (
    <Card title="Skill-gap analysis">
      <div className="flex gap-2">
        <input className="input" value={role} onChange={(e) => setRole(e.target.value)} placeholder="Target role" />
        <button className="btn-primary" disabled={loading || !role} onClick={() => run(async () => setRes((await aiApi.skillGap(role)).data))}>
          {loading ? '…' : 'Analyze'}
        </button>
      </div>
      {res && (
        <div className="mt-3 text-sm">
          {res.haves && <List title="You already have" items={res.haves} />}
          {res.gaps && (
            <div className="mt-2">
              <p className="font-medium text-gray-700">Gaps to close</p>
              {res.gaps.map((g, i) => (
                <p key={i}><span className={`text-xs ${g.priority === 'high' ? 'text-red-600' : 'text-gray-400'}`}>[{g.priority}]</span> {g.skill}</p>
              ))}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}

function Chatbot() {
  const [q, setQ] = useState('');
  const [log, setLog] = useState([]);
  const [loading, run] = useAction();
  async function ask() {
    if (!q.trim()) return;
    const question = q; setQ('');
    setLog((l) => [...l, { role: 'you', text: question }]);
    const r = await run(() => aiApi.chat(question));
    if (r) setLog((l) => [...l, { role: 'ai', text: r.data.answer }]);
  }
  return (
    <Card title="Assistant chatbot" className="lg:col-span-2">
      <div className="mb-3 max-h-60 space-y-2 overflow-y-auto">
        {log.length === 0 && <p className="text-sm text-gray-400">Ask about eligibility, deadlines, your applications…</p>}
        {log.map((m, i) => (
          <div key={i} className={`text-sm ${m.role === 'you' ? 'text-right' : ''}`}>
            <span className={`inline-block rounded-lg px-3 py-1.5 ${m.role === 'you' ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-700'}`}>{m.text}</span>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && ask()} placeholder="Type a question…" />
        <button className="btn-primary" disabled={loading} onClick={ask}>{loading ? '…' : 'Ask'}</button>
      </div>
    </Card>
  );
}

function List({ title, items }) {
  return (
    <div className="mt-2">
      <p className="font-medium text-gray-700">{title}</p>
      <ul className="ml-4 list-disc text-gray-600">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
    </div>
  );
}
