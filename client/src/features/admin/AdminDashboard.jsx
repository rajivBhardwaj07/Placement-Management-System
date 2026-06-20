import { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend,
} from 'recharts';
import toast from 'react-hot-toast';
import { adminApi, aiApi } from '../../api/index.js';
import { StatCard, Card, Spinner } from '../../components/common.jsx';

const COLORS = ['#3b6ef6', '#22c55e', '#f59e0b', '#a855f7', '#ef4444'];

export default function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [narrative, setNarrative] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminApi.stats().then((r) => setStats(r.data));
    aiApi.status().then((r) => setAiEnabled(r.data.enabled)).catch(() => {});
  }, []);
  if (!stats) return <Spinner />;

  async function genNarrative() {
    setBusy(true);
    try { setNarrative((await aiApi.analyticsNarrative()).data); }
    catch (err) { toast.error(err.message); }
    finally { setBusy(false); }
  }

  const { summary, package: pkg, branchWise, packageDistribution } = stats;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">TPO Dashboard</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total students" value={summary.totalStudents} />
        <StatCard label="Placed" value={summary.placedStudents} sub={`${summary.placementRate}% placement rate`} />
        <StatCard label="Drives" value={summary.totalDrives} sub={`${summary.openDrives} open`} />
        <StatCard label="Offers made" value={summary.offersMade} />
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Highest package" value={`${pkg.highest} LPA`} />
        <StatCard label="Average package" value={`${pkg.average} LPA`} />
        <StatCard label="Lowest package" value={`${pkg.lowest} LPA`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Branch-wise placement %">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={branchWise}>
              <XAxis dataKey="branch" /><YAxis /><Tooltip />
              <Bar dataKey="percentage" name="Placed %" fill="#3b6ef6" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Package distribution (LPA)">
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={packageDistribution} dataKey="count" nameKey="label" outerRadius={90} label>
                {packageDistribution.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Legend /><Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card title="AI insights"
        action={aiEnabled && <button className="btn-ghost" onClick={genNarrative} disabled={busy}>{busy ? 'Generating…' : '✨ Generate narrative'}</button>}>
        {!aiEnabled && <p className="text-sm text-gray-400">Enable AI to generate a plain-English summary and a draft announcement.</p>}
        {narrative && (
          <div className="space-y-2 text-sm">
            <p className="text-gray-700">{narrative.summary}</p>
            {narrative.insights && <ul className="ml-4 list-disc text-gray-600">{narrative.insights.map((x, i) => <li key={i}>{x}</li>)}</ul>}
            {narrative.draftAnnouncement && (
              <div className="rounded-lg bg-gray-50 p-3">
                <p className="text-xs font-medium text-gray-500">Draft announcement (copy to Announcements)</p>
                <p className="text-gray-700">{narrative.draftAnnouncement}</p>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
