
import React, { useState, useEffect } from 'react';
import { OnboardingStep, UserProfile } from './types';
import LoginView from './components/LoginView';
import GstVerificationView from './components/GstVerificationView';
import ProfileCreationView from './components/ProfileCreationView';
import DashboardView from './components/DashboardView';
import { Cloud, CloudCheck, LayoutDashboard, LogOut } from 'lucide-react';
import { auth, db } from './lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

const SolrufLogo = () => (
  <div className="flex items-center gap-1.5 cursor-pointer select-none group">
    <span className="text-3xl font-[900] tracking-tighter text-[#4D4D4D] group-hover:text-black transition-colors">S</span>
    <div className="relative w-8 h-8 flex items-center justify-center">
      <div className="absolute w-5 h-5 bg-[#F9D05F] rounded-full group-hover:scale-110 transition-transform"></div>
      {[...Array(8)].map((_, i) => (
        <div
          key={i}
          className="absolute w-1 h-2.5 bg-[#F9D05F] rounded-full"
          style={{
            transform: `rotate(${i * 45}deg) translateY(-7px)`,
            transformOrigin: 'center 7px'
          }}
        ></div>
      ))}
    </div>
    <span className="text-3xl font-[900] tracking-tighter text-[#4D4D4D] group-hover:text-black transition-colors">LRUF</span>
  </div>
);

const App: React.FC = () => {
  const [step, setStep] = useState<OnboardingStep>(OnboardingStep.LOGIN);
  const [user, setUser] = useState<Partial<UserProfile> | null>(null);
  const [isSynced, setIsSynced] = useState(true);
  const [initializing, setInitializing] = useState(true);

  // Check for existing session on web load
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        // Try to fetch profile if session exists
        try {
          const docRef = doc(db, 'users', firebaseUser.uid);
          const docSnap = await getDoc(docRef);

          if (docSnap.exists()) {
            const profile = docSnap.data();
            setUser({
              businessName: profile.businessName,
              contactPerson: profile.contactPerson,
              mobile: profile.mobile,
              gstNumber: profile.gstNumber,
              experienceYears: profile.experienceYears,
              location: profile.location,
              bio: profile.bio,
              services: profile.services
            });
            setStep(OnboardingStep.DASHBOARD);
          } else {
            setUser({ mobile: firebaseUser.phoneNumber?.replace('+91', '') });
            setStep(OnboardingStep.GST_VERIFICATION);
          }
        } catch (error) {
          console.error("Error fetching user profile:", error);
          setUser({ mobile: firebaseUser.phoneNumber?.replace('+91', '') });
          setStep(OnboardingStep.GST_VERIFICATION);
        }
      } else {
        setUser(null);
        setStep(OnboardingStep.LOGIN);
      }
      setInitializing(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLoginSuccess = (mobile: string) => {
    setUser({ mobile });
    setStep(OnboardingStep.GST_VERIFICATION);
  };

  const handleGstSuccess = (gstData: { gstNumber: string; businessName: string }) => {
    setUser(prev => ({ ...prev, ...gstData }));
    setStep(OnboardingStep.PROFILE_CREATION);
  };

  const handleProfileSuccess = (profileData: UserProfile) => {
    setUser(profileData);
    setStep(OnboardingStep.DASHBOARD);
  };

  const handleLogout = async () => {
    await signOut(auth);
    setUser(null);
    setStep(OnboardingStep.LOGIN);
  };

  if (initializing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="flex flex-col items-center gap-4">
          <SolrufLogo />
          <div className="w-48 h-1 bg-slate-100 rounded-full overflow-hidden">
            <div className="h-full bg-[#F9D05F] animate-[progress_1s_infinite]"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA]">
      <header className="sticky top-0 z-50 glass border-b border-slate-200/60 px-6 py-4 flex justify-between items-center">
        <div className="flex items-center gap-8">
          <SolrufLogo />
          {user && step === OnboardingStep.DASHBOARD && (
            <div className={`hidden md:flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest transition-all ${isSynced ? 'text-emerald-600 bg-emerald-50' : 'text-amber-600 bg-amber-50 animate-pulse'}`}>
              {isSynced ? <CloudCheck size={14} /> : <Cloud size={14} />}
              {isSynced ? 'Synced to Solruf Cloud' : 'Syncing changes...'}
            </div>
          )}
        </div>

        {user && (
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-xl">
              <LayoutDashboard size={14} className="text-[#4D4D4D]" />
              <span className="text-[10px] font-black text-[#4D4D4D] uppercase tracking-widest">Partner Portal</span>
            </div>
            <button
              onClick={handleLogout}
              className="group flex items-center gap-2 text-xs font-black text-slate-400 hover:text-red-500 transition-all bg-white hover:bg-red-50 px-5 py-2.5 rounded-xl uppercase tracking-widest border border-slate-100"
            >
              <LogOut size={14} className="group-hover:-translate-x-1 transition-transform" />
              Sign Out
            </button>
          </div>
        )}
      </header>

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 py-8 md:px-8 md:py-12">
        <div className="animate-in fade-in slide-in-from-bottom-6 duration-700">
          {step === OnboardingStep.LOGIN && (
            <LoginView onNext={handleLoginSuccess} />
          )}

          {step === OnboardingStep.GST_VERIFICATION && (
            <GstVerificationView
              mobile={user?.mobile || ''}
              onNext={handleGstSuccess}
              onReject={handleLogout}
            />
          )}

          {step === OnboardingStep.PROFILE_CREATION && (
            <ProfileCreationView
              initialData={user}
              onNext={handleProfileSuccess}
            />
          )}

          {step === OnboardingStep.DASHBOARD && user && (
            <DashboardView profile={user as UserProfile} />
          )}
        </div>
      </main>

      <footer className="py-12 text-center">
        <p className="text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">
          &copy; 2024 SOLRUF India • Building the future of energy
        </p>
        <div className="flex justify-center gap-6 mt-4">
          <a href="#" className="text-[9px] font-bold text-slate-300 hover:text-[#F9D05F] transition-colors uppercase tracking-widest">Privacy Policy</a>
          <a href="#" className="text-[9px] font-bold text-slate-300 hover:text-[#F9D05F] transition-colors uppercase tracking-widest">Terms of Service</a>
          <a href="#" className="text-[9px] font-bold text-slate-300 hover:text-[#F9D05F] transition-colors uppercase tracking-widest">Support</a>
        </div>
      </footer>
    </div>
  );
};

export default App;
