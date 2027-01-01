import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader';
import StatusBanner from '../components/StatusBanner';
import { clearProgress, KIND_LABELS, loadProgress, ProgressState } from '../lib/progress';

const ProgressPage = () => {
  const [progress, setProgress] = useState<ProgressState>(() => loadProgress());

  useEffect(() => {
    const refresh = () => setProgress(loadProgress());
    window.addEventListener('literai-progress', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('literai-progress', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const totalSessions = Object.values(progress.totals).reduce((sum, value) => sum + value, 0);

  return (
    <div className="page-wrap py-10 sm:py-14">
      <PageHeader
        eyebrow="This device"
        title="Your practice progress"
        description="LiterAI saves completed activities in this browser only. There is no login wall, and nothing is uploaded."
        actions={
          totalSessions > 0 ? (
            <button type="button" className="btn-secondary" onClick={() => setProgress(clearProgress())}>
              Clear progress
            </button>
          ) : undefined
        }
      />

      {totalSessions === 0 ? (
        <div className="card p-8 text-center">
          <h2 className="text-2xl font-bold text-ink">No practice yet</h2>
          <p className="mx-auto mt-3 max-w-lg text-slate-600">
            Finish a phonics round, reading passage, conversation, or story prompt and it will show up here.
          </p>
          <Link to="/features" className="btn-primary mt-6">Choose an activity</Link>
        </div>
      ) : (
        <>
          <StatusBanner tone="success">
            {totalSessions} completed {totalSessions === 1 ? 'activity' : 'activities'} saved on this device.
          </StatusBanner>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(progress.totals).map(([kind, count]) => (
              <div key={kind} className="card p-5">
                <p className="text-sm font-bold text-slate-500">{KIND_LABELS[kind as keyof typeof KIND_LABELS]}</p>
                <p className="mt-2 font-display text-3xl text-primary">{count}</p>
              </div>
            ))}
          </div>
          <div className="card mt-8 overflow-hidden">
            <div className="border-b border-stone-300 px-5 py-4">
              <h2 className="text-xl font-bold text-ink">Recent practice</h2>
            </div>
            <ul className="divide-y divide-stone-200">
              {progress.activities.map((activity) => (
                <li key={activity.id} className="px-5 py-4">
                  <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="font-bold text-ink">{activity.title}</p>
                      <p className="text-sm text-slate-600">{activity.detail}</p>
                    </div>
                    <p className="text-sm text-slate-500">
                      {new Date(activity.at).toLocaleString()}
                      {typeof activity.score === 'number' ? ` · Score ${Math.round(activity.score)}` : ''}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </div>
  );
};

export default ProgressPage;
