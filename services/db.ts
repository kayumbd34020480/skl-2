
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  updateDoc, 
  increment, 
  query, 
  where,
  orderBy,
  addDoc,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { firestore } from './firebase';
import { User, Attendance, WorkLog } from '../types';

export const db = {
  // Users
  getUser: async (uid: string): Promise<User | null> => {
    try {
      const docRef = doc(firestore, "users", uid);
      const docSnap = await getDoc(docRef);
      return docSnap.exists() ? docSnap.data() as User : null;
    } catch (e) {
      console.warn("DB: Error fetching user", e);
      return null;
    }
  },

  subscribeToUser: (uid: string, callback: (user: User | null) => void) => {
    const docRef = doc(firestore, "users", uid);
    return onSnapshot(docRef, 
      (docSnap) => {
        callback(docSnap.exists() ? docSnap.data() as User : null);
      },
      (error) => {
        console.warn("DB: User subscription permission denied (expected during logout/login)");
      }
    );
  },

  getUsers: async (): Promise<User[]> => {
    try {
      const querySnapshot = await getDocs(collection(firestore, "users"));
      return querySnapshot.docs.map(doc => doc.data() as User);
    } catch (e) {
      console.error("DB: Failed to fetch users list", e);
      return [];
    }
  },

  subscribeToUsers: (callback: (users: User[]) => void) => {
    return onSnapshot(collection(firestore, "users"), 
      (snapshot) => {
        callback(snapshot.docs.map(doc => doc.data() as User));
      },
      (error) => {
        console.warn("DB: Users list subscription permission denied");
      }
    );
  },

  checkUsernameExists: async (username: string): Promise<boolean> => {
    const normalized = username.toLowerCase().trim();
    try {
      const q = query(collection(firestore, "users"), where("username", "==", normalized));
      const querySnapshot = await getDocs(q);
      return !querySnapshot.empty;
    } catch (e) {
      console.warn("DB: Error checking username uniqueness", e);
      return false;
    }
  },

  saveUser: async (user: User) => {
    await setDoc(doc(firestore, "users", user.id), user);
  },

  updateUserStatus: async (userId: string, isBanned: boolean) => {
    const userRef = doc(firestore, "users", userId);
    await updateDoc(userRef, { isBanned });
  },

  // Attendance
  subscribeToAttendance: (userId?: string, callback?: (records: Attendance[]) => void) => {
    const attendanceRef = collection(firestore, "attendance");
    let q;
    if (userId) {
      q = query(attendanceRef, where("userId", "==", userId));
    } else {
      q = query(attendanceRef, orderBy("date", "desc"));
    }
    return onSnapshot(q, 
      (snapshot) => {
        const records = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance));
        records.sort((a, b) => b.date.localeCompare(a.date) || b.timestamp.localeCompare(a.timestamp));
        if (callback) callback(records);
      },
      (error) => {
        console.warn("DB: Attendance subscription permission denied");
      }
    );
  },

  getAttendance: async (userId?: string): Promise<Attendance[]> => {
    const attendanceRef = collection(firestore, "attendance");
    let q;
    if (userId) {
      q = query(attendanceRef, where("userId", "==", userId));
    } else {
      q = query(attendanceRef, orderBy("date", "desc"));
    }
    try {
      const querySnapshot = await getDocs(q);
      const results = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Attendance));
      return results.sort((a, b) => b.date.localeCompare(a.date) || b.timestamp.localeCompare(a.timestamp));
    } catch (e) {
      console.error("DB: Error fetching attendance", e);
      return [];
    }
  },

  saveAttendance: async (attendance: Omit<Attendance, 'id'>) => {
    await addDoc(collection(firestore, "attendance"), attendance);
  },

  // Work Logs
  subscribeToWorkLogs: (userId?: string, callback?: (logs: WorkLog[]) => void) => {
    const logsRef = collection(firestore, "work_logs");
    let q;
    if (userId) {
      q = query(logsRef, where("userId", "==", userId));
    } else {
      q = query(logsRef);
    }
    return onSnapshot(q, 
      (snapshot) => {
        const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WorkLog));
        logs.sort((a, b) => {
          const dateCompare = b.date.localeCompare(a.date);
          if (dateCompare !== 0) return dateCompare;
          return b.timestamp.localeCompare(a.timestamp);
        });
        if (callback) callback(logs);
      },
      (error) => {
        console.warn("DB: Work logs subscription permission denied");
      }
    );
  },

  getWorkLogs: async (userId?: string): Promise<WorkLog[]> => {
    const logsRef = collection(firestore, "work_logs");
    let q;
    if (userId) {
      q = query(logsRef, where("userId", "==", userId));
    } else {
      q = query(logsRef);
    }
    try {
      const querySnapshot = await getDocs(q);
      const results = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as WorkLog));
      return results.sort((a, b) => {
        const dateCompare = b.date.localeCompare(a.date);
        if (dateCompare !== 0) return dateCompare;
        return b.timestamp.localeCompare(a.timestamp);
      });
    } catch (e) {
      console.error("DB: Error fetching work logs", e);
      return [];
    }
  },

  saveWorkLog: async (log: Omit<WorkLog, 'id'>) => {
    await addDoc(collection(firestore, "work_logs"), {
      ...log,
      status: 'pending'
    });
  },

  approveWorkLog: async (logId: string, userId: string, amount: number) => {
    const logRef = doc(firestore, "work_logs", logId);
    await updateDoc(logRef, { status: 'approved' });
    
    const userRef = doc(firestore, "users", userId);
    await updateDoc(userRef, {
      totalEarnings: increment(amount)
    });
  },

  rejectWorkLog: async (logId: string) => {
    const logRef = doc(firestore, "work_logs", logId);
    await updateDoc(logRef, { status: 'rejected' });
  },

  sendTip: async (userId: string, amount: number, message: string) => {
    const logData: Omit<WorkLog, 'id'> = {
      userId,
      platform: 'Tips',
      description: message || "Admin Gift/Tip",
      earning: amount,
      date: new Date().toISOString().split('T')[0],
      timestamp: new Date().toLocaleTimeString(),
      status: 'approved'
    };
    
    await addDoc(collection(firestore, "work_logs"), logData);
    
    const userRef = doc(firestore, "users", userId);
    await updateDoc(userRef, {
      totalEarnings: increment(amount)
    });
  },

  deductBalance: async (userId: string, amount: number, reason: string) => {
    const logData: Omit<WorkLog, 'id'> = {
      userId,
      platform: 'Deduction',
      description: reason || "Admin Deduction",
      earning: -amount, // Store as negative for history
      date: new Date().toISOString().split('T')[0],
      timestamp: new Date().toLocaleTimeString(),
      status: 'approved'
    };
    
    await addDoc(collection(firestore, "work_logs"), logData);
    
    const userRef = doc(firestore, "users", userId);
    await updateDoc(userRef, {
      totalEarnings: increment(-amount)
    });
  }
};
