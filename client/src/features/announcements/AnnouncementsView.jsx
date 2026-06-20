import { useEffect, useState } from 'react';
import { announcementApi } from '../../api/index.js';
import { Card, Spinner, EmptyState } from '../../components/common.jsx';

export default function AnnouncementsView() {
  const [items, setItems] = useState(null);
  useEffect(() => { announcementApi.list({ limit: 50 }).then((r) => setItems(r.data.items)); }, []);
  if (!items) return <Spinner />;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-gray-900">Announcements</h1>
      {items.length === 0 ? <EmptyState title="No announcements yet" /> : items.map((a) => (
        <Card key={a._id}>
          <div className="flex items-center gap-2">
            {a.pinned && <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-700">Pinned</span>}
            <h3 className="font-semibold text-gray-800">{a.title}</h3>
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-gray-600">{a.body}</p>
          <p className="mt-2 text-xs text-gray-400">{new Date(a.createdAt).toLocaleString()}</p>
        </Card>
      ))}
    </div>
  );
}
