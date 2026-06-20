import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { applicationApi } from '../../api/index.js';
import { Spinner, EmptyState, StatusBadge, Card } from '../../components/common.jsx';

const PIPELINE = ['applied', 'shortlisted', 'interview', 'selected'];

export default function MyApplications() {
  const [apps, setApps] = useState(null);
  const load = () => applicationApi.mine().then((r) => setApps(r.data));
  useEffect(() => { load(); }, []);

  if (!apps) return <Spinner />;

  async function withdraw(id) {
    try { await applicationApi.withdraw(id); toast.success('Withdrawn'); load(); }
    catch (err) { toast.error(err.message); }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">My Applications</h1>
      {apps.length === 0 ? (
        <EmptyState title="No applications yet" hint="Apply to eligible drives to track them here." />
      ) : (
        <div className="space-y-4">
          {apps.map((a) => (
            <Card key={a._id}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-gray-800">{a.drive?.title}</h3>
                  <p className="text-sm text-gray-500">{a.company?.name} · {a.drive?.ctc ? `${a.drive.ctc} LPA` : ''}</p>
                </div>
                <StatusBadge status={a.status} />
              </div>

              {/* Pipeline timeline */}
              {a.status !== 'rejected' ? (
                <div className="mt-4 flex items-center">
                  {PIPELINE.map((step, i) => {
                    const reached = PIPELINE.indexOf(a.status) >= i;
                    return (
                      <div key={step} className="flex flex-1 items-center">
                        <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${reached ? 'bg-brand-600 text-white' : 'bg-gray-200 text-gray-500'}`}>{i + 1}</div>
                        {i < PIPELINE.length - 1 && <div className={`h-1 flex-1 ${PIPELINE.indexOf(a.status) > i ? 'bg-brand-600' : 'bg-gray-200'}`} />}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-3 text-sm text-red-600">This application was not successful.</p>
              )}
              {a.status !== 'rejected' && (
                <div className="mt-1 flex justify-between text-xs capitalize text-gray-500">
                  {PIPELINE.map((s) => <span key={s}>{s}</span>)}
                </div>
              )}

              {a.status === 'applied' && (
                <div className="mt-3 text-right">
                  <button onClick={() => withdraw(a._id)} className="text-sm text-red-600 hover:underline">Withdraw</button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
