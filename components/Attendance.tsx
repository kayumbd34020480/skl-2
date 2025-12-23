
import React, { useState, useEffect } from 'react';
import { User, Attendance } from '../types';
import { db } from '../services/db';

interface AttendanceProps {
  user: User;
}

const AttendanceComponent: React.FC<AttendanceProps> = ({ user }) => {
  const [hasCheckedIn, setHasCheckedIn] = useState(false);
  const [recentRecords, setRecentRecords] = useState<Attendance[]>([]);

  useEffect(() => {
    // Real-time listener for user's own attendance
    const unsubscribe = db.subscribeToAttendance(user.id, (allRecords) => {
      const today = new Date().toISOString().split('T')[0];
      setHasCheckedIn(allRecords.some(r => r.date === today));
      setRecentRecords(allRecords.slice(0, 5));
    });
    return () => unsubscribe();
  }, [user.id]);

  const handleCheckIn = async () => {
    const today = new Date().toISOString().split('T')[0];
    const newRecord: Omit<Attendance, 'id'> = {
      userId: user.id,
      date: today,
      status: 'present',
      timestamp: new Date().toLocaleTimeString(),
    };
    await db.saveAttendance(newRecord);
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
      <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center">
        <span className="bg-emerald-100 p-2 rounded-lg mr-3 text-emerald-600">
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </span>
        Attendance (হাজিরা)
      </h3>

      {!hasCheckedIn ? (
        <div className="text-center py-6">
          <p className="text-slate-600 mb-6 font-medium">Please mark your presence for today.</p>
          <button onClick={handleCheckIn} className="w-full py-4 px-6 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all uppercase tracking-widest text-sm">Mark Present</button>
        </div>
      ) : (
        <div className="bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-xl p-6 text-center animate-in zoom-in duration-300">
          <p className="font-black text-xl">✅ PRESENT TODAY</p>
          <p className="text-xs font-bold opacity-70 mt-1 uppercase tracking-widest">Real-time Verified</p>
        </div>
      )}

      <div className="mt-8">
        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4">Recent History</h4>
        <div className="space-y-3">
          {recentRecords.map(record => (
            <div key={record.id} className="flex justify-between items-center py-2 border-b border-slate-50 last:border-0">
              <span className="text-slate-700 font-bold text-sm">{record.date}</span>
              <span className="text-[10px] bg-slate-100 text-slate-500 font-black px-2 py-1 rounded-md">{record.timestamp}</span>
            </div>
          ))}
          {recentRecords.length === 0 && <p className="text-xs text-slate-400 italic">No history found.</p>}
        </div>
      </div>
    </div>
  );
};

export default AttendanceComponent;
