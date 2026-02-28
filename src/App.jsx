import React, { useState, useMemo, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Users, 
  CalendarDays, 
  PieChart, 
  Settings, 
  Bell, 
  Search, 
  CheckCircle2, 
  XCircle, 
  Clock,
  AlertCircle,
  TrendingUp,
  Sparkles,
  Loader2,
  X,
  FileText,
  Upload,
  FileUp,
  Scale,
  Cloud,
  LogOut,
  Lock,
  Mail
} from 'lucide-react';

// --- Firebase Cloud Database Imports ---
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInWithCustomToken, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  signInAnonymously
} from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, onSnapshot } from 'firebase/firestore';

// --- Firebase Initialization ---
const firebaseConfig = {
  apiKey: "AIzaSyCuD3R6ajYS97lwRrarwuGrU2NGsprZNp4",
  authDomain: "hr-smart-dashboard-b82c1.firebaseapp.com",
  projectId: "hr-smart-dashboard-b82c1",
  storageBucket: "hr-smart-dashboard-b82c1.firebasestorage.app",
  messagingSenderId: "441780398362",
  appId: "1:441780398362:web:068625270cbb768276e4a3"
};
const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);
const appId = typeof __app_id !== 'undefined' ? __app_id : 'default-app-id';

// --- Gemini API Helper ---
const generateWithGemini = async (prompt, asJson = false) => {
  const apiKey = ""; 
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;
  
  const payload = {
    contents: [{ parts: [{ text: prompt }] }],
  };

  if (asJson) {
    payload.generationConfig = {
      responseMimeType: "application/json",
      responseSchema: {
        type: "ARRAY",
        items: { type: "STRING" }
      }
    };
  }

  let retries = 5;
  let delay = 1000;
  
  while (retries > 0) {
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      
      const result = await response.json();
      const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
      
      if (asJson) {
        return JSON.parse(text);
      }
      return text;
    } catch (error) {
      retries--;
      if (retries === 0) throw error;
      await new Promise(res => setTimeout(res, delay));
      delay *= 2;
    }
  }
};

// --- Ethiopian Labor Law Helpers ---
const calculateYearsOfService = (hireDateStr) => {
  if (!hireDateStr) return 0;
  try {
    const hireDate = new Date(hireDateStr);
    if (isNaN(hireDate.getTime())) return 0;
    const today = new Date();
    let years = today.getFullYear() - hireDate.getFullYear();
    if (today.getMonth() < hireDate.getMonth() || (today.getMonth() === hireDate.getMonth() && today.getDate() < hireDate.getDate())) {
      years--;
    }
    return Math.max(0, years);
  } catch (e) {
    return 0;
  }
};

const calculateAnnualLeaveEntitlement = (yearsOfService) => {
  if (yearsOfService < 1) return 14; 
  if (yearsOfService === 1 || yearsOfService === 2) return 16;
  return 16 + Math.floor((yearsOfService - 1) / 2); 
};

const getCurrentBudgetYear = () => {
  const today = new Date();
  const year = today.getFullYear();
  const isPastJuly8 = today.getMonth() > 6 || (today.getMonth() === 6 && today.getDate() >= 8);
  const startYear = isPastJuly8 ? year : year - 1;
  return `${startYear}/${startYear + 1}`;
};

// --- Mock Data (Used only for first-time Cloud Seed) ---
const initialEmployees = [
  { id: 1, name: 'Abebe Kebede', role: 'Frontend Developer', section: 'Web Dev', dept: 'Engineering', hireDate: '2019-05-10', carryOverLeave: 5, usedAnnualLeave: 12, status: 'Active', employmentType: 'Permanent', avatar: 'https://i.pravatar.cc/150?u=1' },
  { id: 2, name: 'Meron Tesfaye', role: 'Backend Developer', section: 'API Dev', dept: 'Engineering', hireDate: '2023-08-01', carryOverLeave: 0, usedAnnualLeave: 14, status: 'Active', employmentType: 'Permanent', avatar: 'https://i.pravatar.cc/150?u=2' },
  { id: 3, name: 'Chala Dida', role: 'HR Manager', section: 'Operations', dept: 'Human Resources', hireDate: '2015-02-15', carryOverLeave: 35, usedAnnualLeave: 5, status: 'Active', employmentType: 'Permanent', avatar: 'https://i.pravatar.cc/150?u=3' },
  { id: 4, name: 'Selamawit Alemu', role: 'Product Manager', section: 'Core Product', dept: 'Product', hireDate: '2020-11-20', carryOverLeave: 10, usedAnnualLeave: 10, status: 'Active', employmentType: 'Permanent', avatar: 'https://i.pravatar.cc/150?u=4' },
  { id: 5, name: 'Dawit Bekele', role: 'QA Engineer', section: 'Testing', dept: 'Engineering', hireDate: '2025-01-10', carryOverLeave: 0, usedAnnualLeave: 2, status: 'Active', employmentType: 'Contractual', avatar: 'https://i.pravatar.cc/150?u=5' },
  { id: 6, name: 'Fikirte Tadesse', role: 'Marketing Lead', section: 'Digital Marketing', dept: 'Marketing', hireDate: '2018-09-01', carryOverLeave: 16, usedAnnualLeave: 19, status: 'Active', employmentType: 'Permanent', avatar: 'https://i.pravatar.cc/150?u=6' },
  { id: 7, name: 'Yared Mulugeta', role: 'Sales Rep', section: 'Direct Sales', dept: 'Sales', hireDate: '2021-03-10', carryOverLeave: 0, usedAnnualLeave: 10, status: 'Terminated', employmentType: 'Permanent', avatar: 'https://i.pravatar.cc/150?u=7' },
];

const initialLeaveRequests = [
  { id: 101, empId: 2, type: 'Annual Leave', startDate: '2026-03-01', endDate: '2026-03-05', status: 'Pending', days: 5 },
  { id: 102, empId: 5, type: 'Sick Leave', startDate: '2026-02-26', endDate: '2026-02-27', status: 'Approved', days: 2 },
  { id: 103, empId: 1, type: 'Annual Leave', startDate: '2026-04-10', endDate: '2026-04-15', status: 'Pending', days: 4 },
  { id: 104, empId: 6, type: 'Annual Leave', startDate: '2026-03-01', endDate: '2026-03-10', status: 'Pending', days: 8 },
  { id: 105, empId: 4, type: 'Maternity Leave', startDate: '2026-05-01', endDate: '2026-08-01', status: 'Approved', days: 90 },
];

// --- Main App Component ---
export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // --- Auth States ---
  const [user, setUser] = useState(null);
  const [isAuthChecked, setIsAuthChecked] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // --- Cloud States ---
  const [isCloudReady, setIsCloudReady] = useState(false);
  const [employees, setEmployees] = useState([]);
  const [leaveRequests, setLeaveRequests] = useState([]);

  // --- Auth Setup ---
  useEffect(() => {
    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        console.error("Auth Error", err);
      }
    };
    initAuth();

    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setIsAuthChecked(true);
    });
    
    return () => unsubscribe();
  }, []);

  // --- Firestore Sync ---
  useEffect(() => {
    if (!user) return;

    // Sync Employees
    const empUnsub = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', 'employees'),
      (snapshot) => {
        if (snapshot.empty && !window.hasSeededEmps) {
           window.hasSeededEmps = true;
           initialEmployees.forEach(emp => {
               setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'employees', emp.id.toString()), emp);
           });
        } else {
           setEmployees(snapshot.docs.map(d => d.data()));
        }
      },
      (err) => console.error("Employee sync error", err)
    );

    // Sync Leave Requests
    const leaveUnsub = onSnapshot(
      collection(db, 'artifacts', appId, 'public', 'data', 'leaveRequests'),
      (snapshot) => {
        if (snapshot.empty && !window.hasSeededLeaves) {
           window.hasSeededLeaves = true;
           initialLeaveRequests.forEach(req => {
               setDoc(doc(db, 'artifacts', appId, 'public', 'data', 'leaveRequests', req.id.toString()), req);
           });
        } else {
           setLeaveRequests(snapshot.docs.map(d => d.data()));
        }
        setIsCloudReady(true);
      },
      (err) => console.error("Leave sync error", err)
    );

    return () => {
      empUnsub();
      leaveUnsub();
    };
  }, [user]);

  // --- Gemini AI States ---
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportContent, setReportContent] = useState(null);
  const [showReportModal, setShowReportModal] = useState(false);
  
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);
  const [aiInsights, setAiInsights] = useState(null);

  // --- Import States ---
  const [showImportModal, setShowImportModal] = useState(false);
  const [importMessage, setImportMessage] = useState(null);
  const [activeSheetUrl, setActiveSheetUrl] = useState('');
  const [contractualSheetUrl, setContractualSheetUrl] = useState('');
  const [terminatedSheetUrl, setTerminatedSheetUrl] = useState('');
  const [balanceSheetUrl, setBalanceSheetUrl] = useState('');
  const [leaveSheetUrl, setLeaveSheetUrl] = useState('');
  
  // --- Dashboard View States ---
  const [breakdownType, setBreakdownType] = useState('dept'); 

  // --- Processed Data ---
  const processedEmployees = useMemo(() => {
    return employees.map(emp => {
      const yearsOfService = calculateYearsOfService(emp.hireDate);
      const entitlement = calculateAnnualLeaveEntitlement(yearsOfService);
      const carryOver = parseInt(emp.carryOverLeave) || 0;
      const totalAvailable = entitlement + carryOver;
      const remaining = totalAvailable - (parseInt(emp.usedAnnualLeave) || 0);

      return {
        ...emp,
        yearsOfService,
        entitlement,
        carryOverLeave: carryOver,
        totalAvailable,
        remaining,
        status: emp.status || 'Active',
        employmentType: emp.employmentType || 'Permanent'
      };
    });
  }, [employees]);
  
  const activeEmployees = useMemo(() => {
    return processedEmployees.filter(emp => emp.status.toLowerCase() !== 'terminated');
  }, [processedEmployees]);

  // --- Auth Handlers ---
  const handleAuthSubmit = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsAuthenticating(true);
    
    try {
      if (isLoginMode) {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (error) {
      let message = error.message;
      if (error.code === 'auth/invalid-credential') message = "Invalid email or password.";
      if (error.code === 'auth/email-already-in-use') message = "An account with this email already exists.";
      if (error.code === 'auth/weak-password') message = "Password should be at least 6 characters.";
      setAuthError(message);
    } finally {
      setIsAuthenticating(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (error) {
      console.error("Logout Error", error);
    }
  };

  // --- Cloud Handlers ---
  const handleUpdateStatus = async (id, newStatus) => {
    if (!user) return;
    const reqToUpdate = leaveRequests.find(req => req.id === id);
    if (reqToUpdate) {
      const reqRef = doc(db, 'artifacts', appId, 'public', 'data', 'leaveRequests', id.toString());
      await setDoc(reqRef, { ...reqToUpdate, status: newStatus }, { merge: true });
    }
  };

  const processCSVText = async (text, type) => {
    if (!user) return;
    setImportMessage({ type: 'info', text: 'Syncing data to Cloud Database...' });
    
    const lines = text.split('\n').filter(line => line.trim() !== '');
    if (lines.length < 2) {
      setImportMessage({ type: 'error', text: 'Data appears empty or missing headers.' });
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
    const data = lines.slice(1).map(line => {
      const values = line.split(',');
      const obj = {};
      headers.forEach((h, i) => {
        let val = values[i] ? values[i].trim() : '';
        if (val.startsWith('"') && val.endsWith('"')) val = val.slice(1, -1);
        obj[h] = val;
      });
      return obj;
    });

    const batchPromises = [];

    if (type === 'permanent_employees' || type === 'contractual_employees' || type === 'terminated_employees') {
      const isTerminated = type === 'terminated_employees';
      const isContractual = type === 'contractual_employees';
      const defaultEmpType = isContractual ? 'Contractual' : 'Permanent';

      const parsedEmployees = data.map((d, i) => ({
        id: d.idno || d.id ? parseInt(d.idno || d.id) : Date.now() + i,
        name: d.employeefullname || d.name || 'Unknown',
        role: d.currentjobtitle || d.role || 'Employee',
        section: d.section || 'General',
        dept: d.department || d.dept || 'General',
        hireDate: d.mmddyy || d.hiredate || d.hire_date || '2024-01-01',
        status: isTerminated ? 'Terminated' : 'Active',
        employmentType: d.employmenttype || defaultEmpType,
        avatar: `https://i.pravatar.cc/150?u=${d.idno || d.id || i}`,
        carryOverLeave: 0, 
        usedAnnualLeave: 0
      }));

      const newEmployeesToSave = parsedEmployees.map(newEmp => {
        const existing = employees.find(e => e.id === newEmp.id);
        if (existing) {
          return { ...newEmp, carryOverLeave: existing.carryOverLeave, usedAnnualLeave: existing.usedAnnualLeave };
        }
        return newEmp;
      });

      newEmployeesToSave.forEach(emp => {
        const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'employees', emp.id.toString());
        batchPromises.push(setDoc(docRef, emp, { merge: true }));
      });

      await Promise.all(batchPromises);
      const label = isTerminated ? 'terminated' : isContractual ? 'contractual' : 'permanent';
      setImportMessage({ type: 'success', text: `Successfully synced ${parsedEmployees.length} ${label} employees to Cloud!` });
    
    } else if (type === 'leave_balances') {
      let updateCount = 0;
      employees.forEach(emp => {
        const balanceRow = data.find(d => 
          (d.no && parseInt(d.no) === emp.id) || 
          (d.empid && parseInt(d.empid) === emp.id) ||
          (d.id && parseInt(d.id) === emp.id) ||
          (d.nameofemployee && d.nameofemployee.toLowerCase() === emp.name.toLowerCase())
        );

        if (balanceRow) {
          updateCount++;
          const carryOverKey = Object.keys(balanceRow).find(k => k.startsWith('unutilised')) || 'carryoverleave';
          const usedKey = Object.keys(balanceRow).find(k => k.startsWith('utilised')) || 'usedleave';

          const updatedEmp = {
            ...emp,
            carryOverLeave: parseInt(balanceRow[carryOverKey] || balanceRow.carryoverleave || balanceRow.carryover || 0),
            usedAnnualLeave: parseInt(balanceRow[usedKey] || balanceRow.usedleave || balanceRow.used || 0)
          };
          
          const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'employees', emp.id.toString());
          batchPromises.push(setDoc(docRef, updatedEmp, { merge: true }));
        }
      });
      
      await Promise.all(batchPromises);
      setImportMessage({ type: 'success', text: `Successfully updated cloud balances for ${updateCount} employees!` });

    } else if (type === 'leave_requests') {
      const newLeaves = data.map((d, i) => ({
        id: d.id ? parseInt(d.id) : Date.now() + i,
        empId: parseInt(d.empid || d.emp_id || 1),
        type: d.type || 'Annual Leave',
        startDate: d.startdate || d.start_date || '',
        endDate: d.enddate || d.end_date || '',
        status: d.status || 'Pending',
        days: parseInt(d.days || 0)
      }));
      
      newLeaves.forEach(req => {
        const docRef = doc(db, 'artifacts', appId, 'public', 'data', 'leaveRequests', req.id.toString());
        batchPromises.push(setDoc(docRef, req, { merge: true }));
      });

      await Promise.all(batchPromises);
      setImportMessage({ type: 'success', text: `Successfully synced ${newLeaves.length} leave records to Cloud!` });
    }
    
    setTimeout(() => setImportMessage(null), 4000);
  };

  const handleFileUpload = (e, type) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => processCSVText(event.target.result, type);
    reader.readAsText(file);
    e.target.value = null; 
  };

  const handleFetchSheet = async (url, type) => {
    if (!url) {
      setImportMessage({ type: 'error', text: 'Please enter a valid Google Sheets CSV URL.' });
      setTimeout(() => setImportMessage(null), 3000);
      return;
    }
    
    try {
      setImportMessage({ type: 'info', text: 'Fetching data from Google Sheets...' });
      const response = await fetch(url);
      if (!response.ok) throw new Error('Network response was not ok');
      const text = await response.text();
      await processCSVText(text, type);
    } catch (error) {
      setImportMessage({ type: 'error', text: 'Failed to fetch. Ensure the link is a "Published to web" CSV link.' });
      setTimeout(() => setImportMessage(null), 4000);
    }
  };

  // --- AI Handlers ---
  const handleGenerateAIReport = async () => {
    setIsGeneratingReport(true);
    setShowReportModal(true);
    setReportContent(null);
    
    const prompt = `
      You are an expert HR Executive Assistant in Ethiopia. Generate a brief, professional weekly HR summary report.
      Ensure you analyze the data in the context of the Ethiopian Labor Law.
      
      Here is the current active HR data:
      Active Employees: ${JSON.stringify(activeEmployees.map(e => ({ name: e.name, dept: e.dept, section: e.section, role: e.role, type: e.employmentType, yearsOfService: e.yearsOfService, carryOverLeave: e.carryOverLeave, entitlementThisYear: e.entitlement, usedLeave: e.usedAnnualLeave })))}
      Leave Requests: ${JSON.stringify(leaveRequests.map(r => ({ empId: r.empId, type: r.type, status: r.status, days: r.days })))}
      
      Format the report with these sections:
      1. 📊 Executive Summary
      2. ⚖️ Labor Law Compliance Risks
      3. ⚠️ Operational Staffing Risks
      4. 💡 Recommendations
    `;
    
    try {
      const report = await generateWithGemini(prompt);
      setReportContent(report);
    } catch (error) {
      setReportContent("An error occurred while generating the report. Please try again.");
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleGenerateAIInsights = async () => {
    setIsGeneratingInsights(true);
    
    const prompt = `
      Analyze this HR data based on Ethiopian Labor Law:
      Active Employees: ${JSON.stringify(activeEmployees.map(e => ({ name: e.name, dept: e.dept, type: e.employmentType, remainingLeave: e.remaining, carryOverLeave: e.carryOverLeave, entitlement: e.entitlement })))}
      Pending Leaves: ${JSON.stringify(leaveRequests.filter(r => r.status === 'Pending').map(r => ({ empId: r.empId, days: r.days, dates: `${r.startDate} to ${r.endDate}` })))}
      
      Provide exactly 3 short, highly actionable insights.
    `;
    
    try {
      const insights = await generateWithGemini(prompt, true);
      setAiInsights(insights);
    } catch (error) {
      console.error("Failed to generate insights", error);
    } finally {
      setIsGeneratingInsights(false);
    }
  };

  // --- Derived Data & Analytics ---
  const pendingRequests = leaveRequests.filter(r => r.status === 'Pending').length;
  const permanentCount = activeEmployees.filter(e => e.employmentType === 'Permanent').length;
  const contractualCount = activeEmployees.filter(e => e.employmentType === 'Contractual').length;
  
  const breakdownData = useMemo(() => {
    const groups = {};
    activeEmployees.forEach(emp => {
      const key = emp[breakdownType] || 'Unassigned';
      if (!groups[key]) groups[key] = { name: key, totalLeave: 0, usedLeave: 0, count: 0 };
      groups[key].totalLeave += emp.totalAvailable;
      groups[key].usedLeave += emp.usedAnnualLeave;
      groups[key].count += 1;
    });
    return Object.entries(groups).map(([name, data]) => ({
      name,
      count: data.count,
      percentage: data.totalLeave ? Math.round((data.usedLeave / data.totalLeave) * 100) : 0,
      used: data.usedLeave,
      total: data.totalLeave
    })).sort((a, b) => b.count - a.count);
  }, [activeEmployees, breakdownType]);

  const smartInsights = useMemo(() => {
    const insights = [];
    activeEmployees.forEach(emp => {
      if (emp.carryOverLeave >= (emp.entitlement * 2)) {
        insights.push({ type: 'alert', message: `Labor Law Risk: ${emp.name} has ${emp.carryOverLeave} carried over days.` });
      }
    });
    if (insights.length === 0) {
      insights.push({ type: 'success', message: 'All systems optimal. No immediate risks detected.' });
    }
    return insights.slice(0, 4);
  }, [activeEmployees]);

  // --- UI Renders ---
  
  if (!isAuthChecked) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50 flex-col gap-4">
        <Loader2 size={48} className="text-indigo-600 animate-spin" />
        <h2 className="text-xl font-bold text-slate-800">Starting HR Smart Hub...</h2>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-100 font-sans p-4">
        <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md overflow-hidden">
          <div className="bg-indigo-900 p-8 text-center">
            <div className="bg-indigo-500 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg">
              <TrendingUp size={32} className="text-white" />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-wider">HR Smart Hub</h1>
          </div>
          <div className="p-8">
            <h2 className="text-xl font-bold text-slate-800 mb-6 text-center">{isLoginMode ? 'Welcome Back' : 'Create an Account'}</h2>
            {authError && <div className="mb-4 bg-rose-50 border border-rose-200 text-rose-700 p-3 rounded-lg text-sm">{authError}</div>}
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-slate-50 border border-slate-300 rounded-lg py-2.5 px-4 text-sm" placeholder="Email" />
              <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-slate-50 border border-slate-300 rounded-lg py-2.5 px-4 text-sm" placeholder="Password" />
              <button type="submit" disabled={isAuthenticating} className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2.5 rounded-lg">
                {isAuthenticating ? <Loader2 size={18} className="animate-spin inline mr-2" /> : null}
                {isLoginMode ? 'Sign In' : 'Create Account'}
              </button>
            </form>
            <button onClick={() => setIsLoginMode(!isLoginMode)} className="mt-6 w-full text-center text-sm text-indigo-600 font-medium">
              {isLoginMode ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!isCloudReady) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-slate-50 flex-col gap-4">
        <Loader2 size={48} className="text-indigo-600 animate-spin" />
        <h2 className="text-xl font-bold text-slate-800">Loading Cloud Workspace...</h2>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 text-slate-800 font-sans">
      <aside className="w-64 bg-indigo-900 text-white flex flex-col shadow-xl hidden md:flex shrink-0">
        <div className="p-6 border-b border-indigo-800 flex items-center gap-2">
          <TrendingUp size={24} />
          <h1 className="text-xl font-bold tracking-wider">HR Hub</h1>
        </div>
        <nav className="flex-1 px-4 py-6 space-y-2">
          <SidebarItem icon={<LayoutDashboard size={20}/>} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <SidebarItem icon={<CalendarDays size={20}/>} label="Leaves" badge={pendingRequests} active={activeTab === 'leaves'} onClick={() => setActiveTab('leaves')} />
          <SidebarItem icon={<Users size={20}/>} label="Employees" active={activeTab === 'employees'} onClick={() => setActiveTab('employees')} />
        </nav>
        <button onClick={handleLogout} className="p-4 border-t border-indigo-800 flex items-center gap-2 text-indigo-200 hover:text-white">
          <LogOut size={20} /> Logout
        </button>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        <header className="h-16 bg-white shadow-sm border-b border-slate-200 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center bg-slate-100 rounded-full px-4 py-2 w-96">
            <Search size={18} className="text-slate-400" />
            <input type="text" placeholder="Search..." className="bg-transparent border-none outline-none ml-3 w-full text-sm" />
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 px-3 py-1.5 rounded-full border border-emerald-200 text-xs font-semibold">
              <Cloud size={14} /> Cloud Active
            </div>
            <img src="https://i.pravatar.cc/150?u=admin" className="w-9 h-9 rounded-full border-2 border-indigo-100" />
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 bg-slate-50/50">
          <div className="mb-6 bg-indigo-50 border border-indigo-100 rounded-lg p-3 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Scale size={18} className="text-indigo-600 shrink-0" />
              <p className="text-sm text-indigo-900 font-medium">
                Aligned with <b>Ethiopian Labor Law</b>. Budget Year: <b>{getCurrentBudgetYear()}</b>
              </p>
            </div>
          </div>

          <div className="mb-8 flex justify-between items-end flex-wrap gap-4">
            <h2 className="text-2xl font-bold text-slate-800">HR Dashboard</h2>
            <div className="flex gap-3">
              <button onClick={() => setShowImportModal(true)} className="bg-white border border-slate-200 px-4 py-2 rounded-lg text-sm flex items-center gap-2 shadow-sm hover:bg-slate-50">
                <Upload size={16} /> Data Studio
              </button>
              <button onClick={handleGenerateAIReport} className="bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm flex items-center gap-2 shadow-sm hover:bg-indigo-700">
                <Sparkles size={16} /> AI Report
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            <StatCard title="Total Staff" value={activeEmployees.length} icon={<Users size={24} className="text-blue-600" />} trend={`${permanentCount} P | ${contractualCount} C`} bgColor="bg-blue-50" />
            <StatCard title="On Leave" value="3" icon={<CalendarDays size={24} className="text-purple-600" />} trend="Current activity" bgColor="bg-purple-50" />
            <StatCard title="Avg Service" value={(activeEmployees.reduce((acc, emp) => acc + emp.yearsOfService, 0) / (activeEmployees.length || 1)).toFixed(1)} icon={<Clock size={24} className="text-amber-600" />} trend="Years" bgColor="bg-amber-50" />
            <StatCard title="Pending" value={pendingRequests} icon={<AlertCircle size={24} className="text-emerald-600" />} trend="Approvals" bgColor="bg-emerald-50" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100 font-bold">Recent Leave Requests</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                      <tr>
                        <th className="p-4">Employee</th>
                        <th className="p-4">Duration</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {leaveRequests.map(req => {
                        const emp = processedEmployees.find(e => e.id === req.empId);
                        if (!emp) return null;
                        return (
                          <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                            <td className="p-4">
                              <div className="font-semibold text-slate-800">{emp.name}</div>
                              <div className="text-xs text-slate-500">{emp.dept}</div>
                            </td>
                            <td className="p-4">{req.days} Days ({req.startDate})</td>
                            <td className="p-4"><StatusBadge status={req.status} /></td>
                            <td className="p-4 text-right">
                              {req.status === 'Pending' && (
                                <div className="flex justify-end gap-2">
                                  <button onClick={() => handleUpdateStatus(req.id, 'Approved')} className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded"><CheckCircle2 size={18} /></button>
                                  <button onClick={() => handleUpdateStatus(req.id, 'Rejected')} className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"><XCircle size={18} /></button>
                                </div>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="space-y-8">
              <div className="bg-gradient-to-br from-indigo-900 to-slate-800 rounded-xl shadow-md border border-indigo-800 p-6 text-white min-h-[400px] flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2"><Sparkles size={20} className="text-indigo-300" /><h3 className="font-bold">AI Insights</h3></div>
                  <button onClick={handleGenerateAIInsights} disabled={isGeneratingInsights} className="p-1.5 bg-white/10 rounded">
                    {isGeneratingInsights ? <Loader2 size={16} className="animate-spin" /> : <TrendingUp size={16} />}
                  </button>
                </div>
                <div className="space-y-4 flex-1 overflow-y-auto pr-2">
                  {(aiInsights || smartInsights).map((insight, idx) => {
                    const insightText = typeof insight === 'string' ? insight : (insight?.message || 'Generated Insight');
                    return (
                      <div key={idx} className="flex gap-3 bg-white/10 p-3 rounded-lg border border-white/5 text-sm">
                        <p className="text-slate-200">{insightText}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {showReportModal && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"><div className="bg-white rounded-2xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
          <h3 className="text-xl font-bold mb-4">AI HR Report</h3>
          <div className="whitespace-pre-wrap text-sm mb-6">{isGeneratingReport ? "Generating..." : reportContent}</div>
          <button onClick={() => setShowReportModal(false)} className="bg-indigo-600 text-white px-4 py-2 rounded">Close</button>
        </div></div>}
        
        {showImportModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl p-6 max-w-3xl w-full">
              <div className="flex justify-between items-center mb-6">
                <h3 className="text-xl font-bold">Data Studio</h3>
                <button onClick={() => setShowImportModal(false)}><X size={24} /></button>
              </div>
              {importMessage && <div className="mb-4 p-3 rounded bg-blue-50 text-blue-700 text-sm">{typeof importMessage.text === 'string' ? importMessage.text : 'Status update'}</div>}
              <div className="space-y-4">
                <ImportRow label="1. Permanent" val={activeSheetUrl} setVal={setActiveSheetUrl} onSync={() => handleFetchSheet(activeSheetUrl, 'permanent_employees')} />
                <ImportRow label="2. Contractual" val={contractualSheetUrl} setVal={setContractualSheetUrl} onSync={() => handleFetchSheet(contractualSheetUrl, 'contractual_employees')} />
                <ImportRow label="3. Terminated" val={terminatedSheetUrl} setVal={setTerminatedSheetUrl} onSync={() => handleFetchSheet(terminatedSheetUrl, 'terminated_employees')} />
                <ImportRow label="4. Leave Balances" val={balanceSheetUrl} setVal={setBalanceSheetUrl} onSync={() => handleFetchSheet(balanceSheetUrl, 'leave_balances')} />
                <ImportRow label="5. Leave Requests" val={leaveSheetUrl} setVal={setLeaveSheetUrl} onSync={() => handleFetchSheet(leaveSheetUrl, 'leave_requests')} />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, badge, active, onClick }) {
  return (
    <div onClick={onClick} className={`flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer ${active ? 'bg-indigo-600/50 text-white' : 'text-indigo-200 hover:bg-indigo-800/50'}`}>
      <div className="flex items-center gap-3">{icon}<span>{label}</span></div>
      {badge > 0 && <span className="bg-rose-500 text-white text-xs px-2 py-0.5 rounded-full">{badge}</span>}
    </div>
  );
}

function StatCard({ title, value, icon, trend, bgColor }) {
  return (
    <div className="bg-white rounded-xl p-6 border border-slate-200 shadow-sm flex flex-col">
      <div className="flex justify-between items-start mb-4">
        <div><p className="text-slate-500 text-sm font-medium">{title}</p><h4 className="text-3xl font-bold">{value}</h4></div>
        <div className={`p-3 rounded-xl ${bgColor}`}>{icon}</div>
      </div>
      <div className="text-xs text-slate-500 bg-slate-50 self-start px-2 py-0.5 rounded">{trend}</div>
    </div>
  );
}

function StatusBadge({ status }) {
  const styles = { Approved: 'bg-emerald-100 text-emerald-700', Pending: 'bg-amber-100 text-amber-700', Rejected: 'bg-rose-100 text-rose-700' };
  return <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${styles[status] || 'bg-slate-100'}`}>{status}</span>;
}

function ImportRow({ label, val, setVal, onSync }) {
  return (
    <div className="flex items-center justify-between p-4 border border-slate-200 rounded-xl">
      <div className="text-sm font-bold w-1/3">{label}</div>
      <div className="flex-1 flex gap-2">
        <input type="text" value={val} onChange={(e) => setVal(e.target.value)} placeholder="CSV Link" className="flex-1 text-xs border p-2 rounded" />
        <button onClick={onSync} className="bg-indigo-50 text-indigo-600 px-3 py-2 rounded text-xs font-bold">Sync</button>
      </div>
    </div>
  );
}