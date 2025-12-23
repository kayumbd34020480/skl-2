
import React, { useState } from 'react';
import { User, WorkLog } from '../types';
import { db } from '../services/db';
import { PLATFORMS, ICONS } from '../constants';

interface WorkLogProps {
  user: User;
}

const WorkLogComponent: React.FC<WorkLogProps> = ({ user }) => {
  const [platform, setPlatform] = useState<WorkLog['platform']>('YouTube');
  const [description, setDescription] = useState('');
  const [earning, setEarning] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description || !earning) return;

    setLoading(true);
    const newLog: Omit<WorkLog, 'id'> = {
      userId: user.id,
      platform,
      description,
      earning: parseFloat(earning),
      date: new Date().toISOString().split('T')[0],
      timestamp: new Date().toLocaleTimeString(),
      status: 'pending',
    };

    try {
      await db.saveWorkLog(newLog);
      setDescription('');
      setEarning('');
    } catch (e) {
      console.error(e);
    }
    setLoading(false);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 h-full">
      <h3 className="text-lg font-bold text-slate-900 mb-6 flex items-center">
        <span className="bg-blue-100 p-2 rounded-lg mr-3 text-blue-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
        </span>
        Submit Work (কাজ জমা দিন)
      </h3>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Platform</label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {PLATFORMS.filter(p => p !== 'Tips').map((p) => (
              <button 
                key={p} 
                type="button" 
                onClick={() => setPlatform(p as any)} 
                className={`flex items-center justify-center p-3 rounded-xl border-2 transition-all ${platform === p ? 'border-indigo-600 bg-indigo-50 text-indigo-700' : 'border-slate-100 bg-slate-50 text-slate-500'}`}
              >
                {ICONS[p as keyof typeof ICONS]}
                <span className="ml-2 text-[11px] font-black">{p}</span>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Description</label>
          <textarea required placeholder="What did you work on?" value={description} onChange={(e) => setDescription(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all resize-none h-24 text-sm font-medium" />
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Expected Earning (৳)</label>
          <input required type="number" placeholder="৳" value={earning} onChange={(e) => setEarning(e.target.value)} className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all font-bold" />
        </div>

        <button disabled={loading} type="submit" className="w-full py-4 bg-slate-900 text-white font-black rounded-xl hover:bg-slate-800 transition-all disabled:opacity-50 uppercase tracking-widest text-sm shadow-xl shadow-slate-100">
          {loading ? 'Sending...' : 'SUBMIT WORK'}
        </button>
      </form>
    </div>
  );
};

export default WorkLogComponent;
