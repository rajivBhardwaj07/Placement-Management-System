import { useState } from 'react';
import toast from 'react-hot-toast';
import { Card } from '../../components/common.jsx';

export default function AdminReports() {
  const [batch, setBatch] = useState('');
  const [downloading, setDownloading] = useState(false);

  // The CSV endpoint needs the Bearer header, so fetch as a blob rather than a plain link.
  async function download() {
    setDownloading(true);
    try {
      const url = `/api/admin/export/placements.csv${batch ? `?batch=${batch}` : ''}`;
      const res = await fetch(url, { headers: { Authorization: `Bearer ${localStorage.getItem('pms_token')}` } });
      if (!res.ok) throw new Error('Export failed');
      const blob = await res.blob();
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'placements.csv';
      a.click();
      URL.revokeObjectURL(a.href);
      toast.success('Downloaded placements.csv');
    } catch (err) { toast.error(err.message); }
    finally { setDownloading(false); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">Reports</h1>
      <Card title="Placement data export (CSV)">
        <p className="mb-3 text-sm text-gray-500">Export student placement data — name, branch, CGPA, status, company, CTC.</p>
        <div className="flex items-end gap-2">
          <div>
            <label className="label">Filter by batch (optional)</label>
            <input className="input" value={batch} onChange={(e) => setBatch(e.target.value)} placeholder="2026" />
          </div>
          <button className="btn-primary" onClick={download} disabled={downloading}>{downloading ? 'Preparing…' : 'Download CSV'}</button>
        </div>
      </Card>
    </div>
  );
}
