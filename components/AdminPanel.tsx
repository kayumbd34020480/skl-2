
import React, { useState, useEffect } from 'react';
import { User, WorkLog, Attendance } from '../types';
import { db } from '../services/db';
import { ICONS, PLATFORMS } from '../constants';

const AdminPanel: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<WorkLog[]>([]);
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [filterUser, setFilterUser] = useState<string>('all');
  const [filterDate, setFilterDate] = useState<string>('');
  const [filterWorkDate, setFilterWorkDate] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'requests' | 'work' | 'attendance' | 'banlist'>('requests');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  
  const [selectedAttendanceUserId, setSelectedAttendanceUserId] = useState<string | null>(null);
  const [tippingUserId, setTippingUserId] = useState<string | null>(null);
  const [tipAmount, setTipAmount] = useState('');
  const [tipReason, setTipReason] = useState('');
  
  const [deductingUserId, setDeductingUserId] = useState<string | null>(null);
  const [deductAmount, setDeductAmount] = useState('');
  const [deductReason, setDeductReason] = useState('');

  useEffect(() => {
    const unsubscribeUsers = db.subscribeToUsers((allUsers) => {
      setUsers(allUsers);
      if (loading) setLoading(false);
    });

    const unsubscribeLogs = db.subscribeToWorkLogs(undefined, (allLogs) => {
      setLogs(allLogs);
    });

    const unsubscribeAttendance = db.subscribeToAttendance(undefined, (allAttendance) => {
      setAttendance(allAttendance);
    });

    return () => {
      unsubscribeUsers();
      unsubscribeLogs();
      unsubscribeAttendance();
    };
  }, []);

  const pendingRequests = logs.filter(l => l.status === 'pending');
  const totalEarnings = logs.filter(l => l.status === 'approved').reduce((sum, log) => sum + log.earning, 0);
  
  const activeUsers = users.filter(u => !u.isBanned);
  const bannedUsers = users.filter(u => u.isBanned);

  const filteredLogs = logs
    .filter(l => l.status === 'approved')
    .filter(l => filterUser === 'all' || l.userId === filterUser)
    .filter(l => filterWorkDate === '' || l.date === filterWorkDate);
  
  const handleApprove = async (logId: string, userId: string, amount: number) => {
    setActionLoading(logId);
    try {
      await db.approveWorkLog(logId, userId, amount);
    } catch (e) {
      console.error(e);
    }
    setActionLoading(null);
  };

  const handleReject = async (logId: string) => {
    setActionLoading(logId);
    try {
      await db.rejectWorkLog(logId);
    } catch (e) {
      console.error(e);
    }
    setActionLoading(null);
  };

  const handleSendTip = async (userId: string, username: string) => {
    const amount = parseFloat(tipAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    setActionLoading(`tip-${userId}`);
    try {
      await db.sendTip(userId, amount, tipReason || "Special Gift from Admin");
      setTipAmount('');
      setTipReason('');
      setTippingUserId(null);
    } catch (e) {
      console.error(e);
    }
    setActionLoading(null);
  };

  const handleDeduct = async (userId: string) => {
    const amount = parseFloat(deductAmount);
    if (isNaN(amount) || amount <= 0) return;
    
    setActionLoading(`deduct-${userId}`);
    try {
      await db.deductBalance(userId, amount, deductReason || "Balance Adjustment");
      setDeductAmount('');
      setDeductReason('');
      setDeductingUserId(null);
    } catch (e) {
      console.error(e);
    }
    setActionLoading(null);
  };

  const handleToggleBan = async (user: User) => {
    if (user.role === 'admin') return;
    const confirmMsg = user.isBanned 
      ? `Are you sure you want to UNBAN ${user.fullName}?` 
      : `Are you sure you want to BAN ${user.fullName}? This will block their access.`;
    
    if (window.confirm(confirmMsg)) {
      setActionLoading(`ban-${user.id}`);
      try {
        await db.updateUserStatus(user.id, !user.isBanned);
      } catch (e) {
        console.error(e);
      }
      setActionLoading(null);
    }
  };

  const getUserPlatformEarnings = (userId: string) => {
    const userLogs = logs.filter(log => log.userId === userId && log.status === 'approved');
    return PLATFORMS.reduce((acc, platform) => {
      acc[platform] = userLogs
        .filter(log => log.platform === platform)
        .reduce((sum, log) => sum + log.earning, 0);
      return acc;
    }, {} as Record<string, number>);
  };

  const selectedUserAttendance = attendance.filter(a => a.userId === selectedAttendanceUserId);

  if (loading) return (
    <div className="flex flex-col items-center justify-center py-20 space-y-4">
      <div className="w-12 h-12 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
      <div className="text-slate-400 font-bold animate-pulse uppercase tracking-widest text-xs">Connecting Stream...</div>
    </div>
  );

  return (
    <div className="space-y-6 sm:space-y-12 animate-in fade-in duration-500">
       <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="px-1">
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">Admin Center</h2>
            <p className="text-slate-500 text-sm sm:text-base font-medium mt-2 italic">Real-time Operations Monitoring</p>
          </div>
          <div className="flex gap-2">
            {(filterUser !== 'all' || filterDate !== '' || filterWorkDate !== '') && (
              <button 
                onClick={() => { setFilterUser('all'); setFilterDate(''); setFilterWorkDate(''); }} 
                className="self-start px-4 py-2 bg-slate-200 text-slate-700 rounded-xl text-xs font-black hover:bg-slate-300 transition-all active:scale-95 flex items-center gap-2"
              >
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
                RESET FILTERS
              </button>
            )}
          </div>
       </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
        <div className="bg-indigo-600 p-4 sm:p-6 rounded-2xl sm:rounded-3xl text-white shadow-lg shadow-indigo-100 flex flex-col justify-between">
          <p className="text-indigo-100 text-[10px] font-black uppercase tracking-widest">Revenue</p>
          <p className="text-xl sm:text-3xl font-black mt-1">৳ {totalEarnings.toLocaleString()}</p>
        </div>
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Team</p>
          <p className="text-xl sm:text-3xl font-black text-slate-900 mt-1">{activeUsers.length}</p>
        </div>
        <div className="bg-amber-500 p-4 sm:p-6 rounded-2xl sm:rounded-3xl text-white shadow-lg shadow-amber-100 flex flex-col justify-between">
          <p className="text-amber-100 text-[10px] font-black uppercase tracking-widest">Tasks</p>
          <p className="text-xl sm:text-3xl font-black mt-1">{pendingRequests.length}</p>
        </div>
        <div className="bg-white p-4 sm:p-6 rounded-2xl sm:rounded-3xl border border-slate-200 shadow-sm flex flex-col justify-between">
          <p className="text-slate-400 text-[10px] font-black uppercase tracking-widest">Active Today</p>
          <p className="text-xl sm:text-3xl font-black text-emerald-600 mt-1">
            {attendance.filter(a => a.date === new Date().toISOString().split('T')[0]).length}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-10">
        <div className="lg:col-span-4 space-y-4">
          <h3 className="text-sm font-black text-slate-400 flex items-center px-1 uppercase tracking-[0.2em]">The Squad</h3>
          <div className="flex lg:flex-col overflow-x-auto lg:overflow-y-auto pb-4 lg:pb-0 gap-3 sm:gap-4 lg:max-h-[800px] custom-scrollbar no-scrollbar-mobile">
            {activeUsers.map(u => {
              const platformEarnings = getUserPlatformEarnings(u.id);
              const isSelected = filterUser === u.id;
              return (
                <div key={u.id} className={`flex-shrink-0 w-64 lg:w-full p-4 sm:p-5 rounded-2xl sm:rounded-3xl border flex flex-col gap-3 transition-all duration-300 ${isSelected ? 'border-indigo-600 bg-indigo-50 shadow-xl ring-2 ring-indigo-500/10' : 'border-slate-100 bg-white shadow-sm'}`}>
                  <button onClick={() => setFilterUser(isSelected ? 'all' : u.id)} className="w-full text-left flex justify-between items-start">
                    <div className="truncate">
                      <p className={`font-black text-base sm:text-lg tracking-tight leading-none truncate ${isSelected ? 'text-indigo-700' : 'text-slate-900'}`}>{u.fullName}</p>
                      <p className="text-[10px] text-slate-500 mt-1 font-bold lowercase truncate max-w-[150px]">{u.email}</p>
                    </div>
                    <div className="text-right flex-shrink-0 ml-2">
                      <p className={`text-base sm:text-xl font-black leading-none ${isSelected ? 'text-indigo-600' : 'text-slate-900'}`}>৳ {u.totalEarnings.toLocaleString()}</p>
                    </div>
                  </button>
                  <div className="grid grid-cols-2 gap-1.5">
                    {PLATFORMS.filter(p => !['Tips', 'Deduction'].includes(p)).map(p => (
                      <div key={p} className="flex items-center bg-white px-2 py-1 rounded-lg border border-slate-50 shadow-[0_1px_2px_rgba(0,0,0,0.02)]">
                        <span className="text-[9px] font-black text-slate-500 uppercase">{p}: ৳{platformEarnings[p] || 0}</span>
                      </div>
                    ))}
                  </div>
                  <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
                    {tippingUserId === u.id ? (
                      <div className="flex flex-col gap-2 animate-in slide-in-from-top-1">
                        <div className="flex gap-2">
                          <input type="number" placeholder="৳ Amount" value={tipAmount} onChange={(e) => setTipAmount(e.target.value)} className="w-1/2 bg-white border border-slate-200 text-xs font-black px-3 py-2 rounded-xl focus:outline-none" />
                          <input type="text" placeholder="Reason" value={tipReason} onChange={(e) => setTipReason(e.target.value)} className="w-1/2 bg-white border border-slate-200 text-xs font-black px-3 py-2 rounded-xl focus:outline-none" />
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handleSendTip(u.id, u.fullName)} className="flex-1 bg-emerald-500 text-white text-[10px] font-black px-3 py-2 rounded-xl uppercase">GIVE GIFT</button>
                          <button onClick={() => setTippingUserId(null)} className="bg-slate-200 text-slate-600 text-[10px] font-black px-3 py-2 rounded-xl">X</button>
                        </div>
                      </div>
                    ) : deductingUserId === u.id ? (
                      <div className="flex flex-col gap-2 animate-in slide-in-from-bottom-1">
                        <div className="flex gap-2">
                          <input type="number" placeholder="৳ Amount" value={deductAmount} onChange={(e) => setDeductAmount(e.target.value)} className="w-1/2 bg-white border border-slate-200 text-xs font-black px-3 py-2 rounded-xl focus:outline-none" />
                          <input type="text" placeholder="Reason" value={deductReason} onChange={(e) => setDeductReason(e.target.value)} className="w-1/2 bg-white border border-slate-200 text-xs font-black px-3 py-2 rounded-xl focus:outline-none" />
                        </div>
                        <div className="flex gap-2">
                          <button onClick={() => handleDeduct(u.id)} className="flex-1 bg-red-600 text-white text-[10px] font-black px-3 py-2 rounded-xl uppercase">CONFIRM REMOVE</button>
                          <button onClick={() => setDeductingUserId(null)} className="bg-slate-200 text-slate-600 text-[10px] font-black px-3 py-2 rounded-xl">X</button>
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2">
                        <button onClick={() => { setTippingUserId(u.id); setDeductingUserId(null); }} className="py-2 bg-emerald-50 text-emerald-600 text-[10px] font-black rounded-xl border border-emerald-100 transition-all active:scale-95 uppercase tracking-tighter">GIFT</button>
                        <button onClick={() => { setDeductingUserId(u.id); setTippingUserId(null); }} className="py-2 bg-red-50 text-red-600 text-[10px] font-black rounded-xl border border-red-100 transition-all active:scale-95 uppercase tracking-tighter">REMOVE</button>
                        {u.role !== 'admin' && (
                          <button 
                            disabled={actionLoading === `ban-${u.id}`}
                            onClick={() => handleToggleBan(u)} 
                            className="col-span-2 py-2 text-[10px] font-black rounded-xl border border-slate-100 transition-all active:scale-95 uppercase tracking-tighter text-slate-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100"
                          >
                            {actionLoading === `ban-${u.id}` ? '...' : 'BAN ACCOUNT'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="flex bg-slate-100 p-1 rounded-2xl w-full sm:w-fit shadow-inner overflow-x-auto custom-scrollbar no-scrollbar-mobile">
            {[
              { id: 'requests', label: 'Requests' },
              { id: 'work', label: 'Work' },
              { id: 'attendance', label: 'Attendance' },
              { id: 'banlist', label: 'Ban List' }
            ].map((t) => (
              <button 
                key={t.id} 
                onClick={() => setActiveTab(t.id as any)} 
                className={`flex-1 sm:flex-none px-5 sm:px-6 py-2.5 sm:py-3 rounded-xl text-[11px] sm:text-sm font-black transition-all whitespace-nowrap ${activeTab === t.id ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500'}`}
              >
                {t.label} 
                {t.id === 'requests' && pendingRequests.length > 0 && ` (${pendingRequests.length})`}
                {t.id === 'banlist' && bannedUsers.length > 0 && ` (${bannedUsers.length})`}
              </button>
            ))}
          </div>

          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden min-h-[400px]">
            {activeTab === 'requests' && (
              <div className="p-4 sm:p-8">
                <h4 className="text-sm font-black text-slate-400 mb-6 uppercase tracking-widest">Real-time Approval Queue</h4>
                <div className="space-y-3 sm:space-y-4">
                  {pendingRequests.map(req => {
                    const reqUser = users.find(u => u.id === req.userId);
                    return (
                      <div key={req.id} className="bg-slate-50/50 rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-slate-100 flex flex-col gap-4 sm:gap-6 hover:shadow-md transition-all">
                        <div className="flex items-start gap-3 sm:gap-4">
                           <div className="bg-white p-2.5 sm:p-3 rounded-xl sm:rounded-2xl shadow-sm border border-slate-50 flex-shrink-0">{ICONS[req.platform as keyof typeof ICONS]}</div>
                           <div className="flex-1 min-w-0">
                              <p className="text-sm sm:text-base font-black text-slate-900 leading-tight mb-1">{req.description}</p>
                              <p className="text-[10px] sm:text-xs text-slate-500 font-bold">Worker: <span className="text-indigo-600 font-black">{reqUser?.fullName}</span> • {req.date}</p>
                           </div>
                        </div>
                        <div className="flex items-center justify-between mt-1 sm:mt-0 gap-4">
                           <p className="text-xl sm:text-2xl font-black text-slate-900 tracking-tighter">৳{req.earning}</p>
                           <div className="flex gap-2 flex-1 sm:flex-none justify-end">
                              <button 
                                disabled={!!actionLoading} 
                                onClick={() => handleApprove(req.id, req.userId, req.earning)} 
                                className="flex-1 sm:flex-none bg-emerald-600 text-white text-[10px] sm:text-xs font-black px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:bg-emerald-700 active:scale-95 disabled:opacity-50 transition-all uppercase"
                              >
                                APPROVE
                              </button>
                              <button 
                                disabled={!!actionLoading} 
                                onClick={() => handleReject(req.id)} 
                                className="flex-1 sm:flex-none bg-white text-red-600 border border-red-100 text-[10px] sm:text-xs font-black px-4 sm:px-6 py-2.5 sm:py-3 rounded-xl hover:bg-red-50 active:scale-95 disabled:opacity-50 transition-all uppercase"
                              >
                                REJECT
                              </button>
                           </div>
                        </div>
                      </div>
                    );
                  })}
                  {pendingRequests.length === 0 && (
                    <div className="text-center py-20">
                      <div className="bg-slate-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                        <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>
                      </div>
                      <p className="text-slate-400 text-sm font-black uppercase tracking-widest">No pending tasks</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {activeTab === 'work' && (
              <div className="p-4 sm:p-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none">Earning History</h4>
                    <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase">Approved Records</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="relative">
                      <input 
                        type="date" 
                        value={filterWorkDate}
                        onChange={(e) => setFilterWorkDate(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs font-black text-slate-900 outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                      />
                    </div>
                    {filterWorkDate && (
                      <button 
                        onClick={() => setFilterWorkDate('')}
                        className="bg-slate-100 text-slate-500 px-3 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                <div className="border border-slate-100 rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-50 text-slate-500 font-black uppercase tracking-widest text-[9px] sm:text-[10px] sticky top-0 z-10">
                        <tr>
                          <th className="px-4 sm:px-8 py-4 sm:py-5">Worker</th>
                          <th className="px-4 sm:px-8 py-4 sm:py-5 hidden xs:table-cell">Platform</th>
                          <th className="px-4 sm:px-8 py-4 sm:py-5">Task</th>
                          <th className="px-4 sm:px-8 py-4 sm:py-5 text-right">Earning</th>
                        </tr>
                      </thead>
                    </table>
                  </div>
                  <div className="max-h-[280px] overflow-y-auto custom-scrollbar">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <tbody className="divide-y divide-slate-100">
                        {filteredLogs.map(log => {
                          const user = users.find(u => u.id === log.userId);
                          return (
                            <tr key={log.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="px-4 sm:px-8 py-4 sm:py-5">
                                <p className="font-black text-slate-900">{user?.fullName}</p>
                                <p className="text-[9px] text-slate-400 xs:hidden lowercase">{user?.email}</p>
                                <p className="text-[8px] text-slate-400 mt-0.5 font-bold uppercase">{log.date}</p>
                              </td>
                              <td className="px-4 sm:px-8 py-4 sm:py-5 hidden xs:table-cell font-bold text-slate-500">{log.platform}</td>
                              <td className="px-4 sm:px-8 py-4 sm:py-5 text-slate-500 font-medium max-w-[120px] sm:max-w-xs truncate">{log.description}</td>
                              <td className={`px-4 sm:px-8 py-4 sm:py-5 text-right font-black ${log.earning < 0 ? 'text-red-600' : 'text-emerald-600'}`}>৳{log.earning}</td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {filteredLogs.length === 0 && (
                      <div className="py-20 text-center">
                        <p className="text-slate-300 text-[10px] font-black uppercase tracking-[0.2em]">No records found</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'attendance' && (
              <div className="p-4 sm:p-8 flex flex-col h-full">
                <div className="mb-6">
                  <h4 className="text-sm font-black text-slate-900 uppercase tracking-widest leading-none">Attendance Portal</h4>
                  <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">Select a worker to see their records</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-1">
                  <div className="md:col-span-4 border border-slate-100 rounded-2xl bg-slate-50/30 overflow-hidden">
                    <div className="bg-slate-50 px-4 py-3 border-b border-slate-100">
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">The Squad</p>
                    </div>
                    <div className="max-h-[300px] overflow-y-auto custom-scrollbar divide-y divide-slate-100">
                      {activeUsers.map(u => (
                        <button 
                          key={u.id}
                          onClick={() => setSelectedAttendanceUserId(u.id)}
                          className={`w-full text-left px-4 py-3.5 transition-all flex items-center justify-between group ${selectedAttendanceUserId === u.id ? 'bg-indigo-600 text-white' : 'hover:bg-indigo-50 text-slate-900'}`}
                        >
                          <span className="text-xs font-black">{u.fullName}</span>
                          <svg className={`w-3 h-3 transition-transform ${selectedAttendanceUserId === u.id ? 'translate-x-1' : 'opacity-0 group-hover:opacity-100'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="md:col-span-8 flex flex-col">
                    {selectedAttendanceUserId ? (
                      <div className="border border-slate-100 rounded-2xl overflow-hidden flex flex-col">
                        <div className="bg-indigo-50/50 px-5 py-3 border-b border-slate-100 flex justify-between items-center">
                          <p className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">
                            History: {users.find(u => u.id === selectedAttendanceUserId)?.fullName}
                          </p>
                          <span className="bg-white px-2 py-0.5 rounded-lg text-[9px] font-black text-slate-400 border border-slate-100">
                            {selectedUserAttendance.length} RECORDS
                          </span>
                        </div>
                        <div className="max-h-[250px] overflow-y-auto custom-scrollbar bg-white">
                          <table className="w-full text-left text-xs">
                            <thead className="sticky top-0 bg-slate-50 text-slate-500 text-[9px] font-black uppercase tracking-widest z-10 border-b border-slate-100">
                              <tr>
                                <th className="px-5 py-3">Date</th>
                                <th className="px-5 py-3 text-right">Time</th>
                                <th className="px-5 py-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                              {selectedUserAttendance.map(a => (
                                <tr key={a.id} className="hover:bg-slate-50/50">
                                  <td className="px-5 py-3 font-bold text-slate-700">{a.date}</td>
                                  <td className="px-5 py-3 text-right text-slate-400 font-medium">{a.timestamp}</td>
                                  <td className="px-5 py-3 text-right">
                                    <span className="px-1.5 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[8px] font-black uppercase">PRESENT</span>
                                  </td>
                                </tr>
                              ))}
                              {selectedUserAttendance.length === 0 && (
                                <tr>
                                  <td colSpan={3} className="py-12 text-center text-slate-300 italic font-bold uppercase text-[9px] tracking-widest">No presence recorded</td>
                                </tr>
                              )}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ) : (
                      <div className="border-2 border-dashed border-slate-100 rounded-3xl flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50/20">
                        <div className="w-12 h-12 bg-white rounded-2xl shadow-sm border border-slate-50 flex items-center justify-center mb-4">
                          <svg className="w-6 h-6 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                        </div>
                        <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] leading-relaxed max-w-[200px]">
                          Select a squad member to view attendance logs
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'banlist' && (
              <div className="p-4 sm:p-8 flex flex-col">
                <div className="mb-6">
                  <h4 className="text-sm font-black text-red-600 uppercase tracking-widest leading-none">Suspended Accounts</h4>
                  <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">Banned workers are managed here</p>
                </div>

                <div className="border border-slate-100 rounded-2xl overflow-hidden bg-slate-50/30">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-100 text-slate-500 font-black uppercase tracking-widest text-[9px] sm:text-[10px] sticky top-0 z-10 border-b border-slate-200">
                        <tr>
                          <th className="px-5 py-4">Worker</th>
                          <th className="px-5 py-4">Email</th>
                          <th className="px-5 py-4 text-right">Actions</th>
                        </tr>
                      </thead>
                    </table>
                  </div>
                  <div className="max-h-[300px] overflow-y-auto custom-scrollbar bg-white">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <tbody className="divide-y divide-slate-100">
                        {bannedUsers.map(u => (
                          <tr key={u.id} className="hover:bg-red-50/30 transition-colors">
                            <td className="px-5 py-4">
                              <span className="font-black text-slate-900">{u.fullName}</span>
                            </td>
                            <td className="px-5 py-4 text-slate-500 lowercase truncate max-w-[100px] sm:max-w-none">{u.email}</td>
                            <td className="px-5 py-4 text-right">
                              <button 
                                disabled={actionLoading === `ban-${u.id}`}
                                onClick={() => handleToggleBan(u)}
                                className="px-3 py-2 bg-emerald-600 text-white text-[9px] font-black rounded-lg hover:bg-emerald-700 transition-all active:scale-95 disabled:opacity-50 uppercase whitespace-nowrap"
                              >
                                {actionLoading === `ban-${u.id}` ? '...' : 'UNBAN'}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {bannedUsers.length === 0 && (
                      <div className="py-20 text-center flex flex-col items-center bg-white">
                        <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center border border-slate-100 mb-4 shadow-sm">
                          <svg className="w-8 h-8 text-emerald-200" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" /></svg>
                        </div>
                        <p className="text-slate-300 text-[10px] font-black uppercase tracking-[0.2em]">The squad is clean</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
