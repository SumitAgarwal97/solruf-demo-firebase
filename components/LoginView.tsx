
import React, { useState, useEffect } from 'react';
import { Phone, ArrowRight, ShieldCheck, Loader2, MessageSquare, ArrowLeft, Zap } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';

interface Props {
  onNext: (mobile: string) => void;
}

declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
  }
}

const LoginView: React.FC<Props> = ({ onNext }) => {
  const [step, setStep] = useState<'MOBILE' | 'OTP'>('MOBILE');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const configured = isFirebaseConfigured();

  const handleDemoLogin = () => {
    setIsLoading(true);
    setTimeout(() => {
      onNext("9999999999");
      setIsLoading(false);
    }, 1000);
  };

  useEffect(() => {
    // Log project ID to ensure we're targeting the right backend
    console.log("Firebase initialized with Project ID:", auth.app.options.projectId);

    // Explicitly disable test mode to ensure standard flow (unless you really want it)
    auth.settings.appVerificationDisabledForTesting = false;

    // Initialize RecaptchaVerifier on mount or when returning to MOBILE step
    if (step === 'MOBILE' && !window.recaptchaVerifier && configured) {
      try {
        window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
          'size': 'invisible',
          'callback': () => {
            // reCAPTCHA solved
          },
          'expired-callback': () => {
            setError('Recaptcha expired. Please try again.');
          }
        });
      } catch (err) {
        console.warn("Recaptcha likely already initialized", err);
      }
    }

    return () => {
      // Clear verifier on unmount to prevent "already rendered" errors
      if (step !== 'MOBILE' && window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
          // @ts-ignore
          window.recaptchaVerifier = null;
        } catch (e) {
          console.error("Error clearing recaptcha verifier:", e);
        }
      }
    };
  }, [step, configured]);

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mobile.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }

    if (!configured) {
      setStep('OTP');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const appVerifier = window.recaptchaVerifier;
      // Format to match EXACTLY how test number is registered in Firebase Console
      // Firebase Console shows: +91 1234 567 890, so we format it the same way
      const phoneNumber = `+91 ${mobile.slice(0, 4)} ${mobile.slice(4, 7)} ${mobile.slice(7)}`;

      console.log('Attempting login with:', phoneNumber);

      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier as RecaptchaVerifier);
      console.log('SMS sent, confirmation object received');
      setConfirmationResult(confirmation);
      setStep('OTP');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/invalid-app-credential') {
        setError("Domain not authorized in Firebase Console.");
      } else {
        setError(err.message || 'Failed to send OTP.');
      }

      // Reset recaptcha on error so it can be retried
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.render().then(widgetId => {
            // @ts-ignore
            window.grecaptcha.reset(widgetId);
          });
        } catch (e) {
          console.error("Error resetting recaptcha:", e);
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP');
      return;
    }

    if (!configured) {
      onNext(mobile || "9999999999");
      return;
    }

    if (!confirmationResult) {
      setError("Session expired. Please restart login.");
      return;
    }

    setIsLoading(true);
    try {
      console.log("Verifying OTP:", otp);
      await confirmationResult.confirm(otp);
      console.log("OTP Verified. User signed in.");
      // User is signed in.
      onNext(mobile);
    } catch (err: any) {
      console.error("OTP Verification failed", err);
      // Detailed error message for 'INVALID_CODE' to help user
      if (err.code === 'auth/invalid-verification-code') {
        setError(`Invalid code. If using a test number, ensure it acts exactly as registered (e.g. +91 12345... vs +9112345...).`);
      } else {
        setError(err.message || 'Invalid or expired OTP');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto md:mt-10 lg:mt-20 px-4">
      <div className="bg-white p-8 md:p-16 rounded-[3.5rem] shadow-[0_40px_100px_rgba(77,77,77,0.08)] border border-slate-100 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-[#F9D05F]/5 rounded-full -mr-24 -mt-24"></div>

        {step === 'OTP' && (
          <button
            onClick={() => {
              setStep('MOBILE');
              setOtp('');
              setError('');
            }}
            className="mb-8 flex items-center gap-2 text-[10px] font-black text-slate-400 hover:text-[#4D4D4D] transition-colors uppercase tracking-widest"
          >
            <ArrowLeft size={14} /> Back to Mobile
          </button>
        )}

        <div className="w-20 h-20 bg-[#F9D05F]/15 rounded-3xl flex items-center justify-center mb-10 text-[#4D4D4D] shadow-inner">
          {step === 'MOBILE' ? <Phone size={40} strokeWidth={2.5} /> : <MessageSquare size={40} strokeWidth={2.5} />}
        </div>

        <h1 className="text-4xl md:text-5xl font-black text-[#4D4D4D] tracking-tighter mb-4 uppercase leading-none">
          {step === 'MOBILE' ? 'Installer Portal' : 'Verification'}
        </h1>
        <p className="text-slate-500 font-bold mb-12 text-lg">
          {step === 'MOBILE' ? 'Sign in to your official installer dashboard.' : `We've sent a code to +91 ${mobile}`}
        </p>

        <form onSubmit={step === 'MOBILE' ? handleMobileSubmit : handleOtpSubmit} className="space-y-8">
          <div className="relative group">
            <label className="block text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 group-focus-within:text-[#F9D05F] transition-colors">
              {step === 'MOBILE' ? 'India Mobile Number' : '6-Digit Access Code'}
            </label>
            <div className="relative">
              {step === 'MOBILE' && (
                <div className="absolute left-6 top-1/2 -translate-y-1/2 flex items-center gap-2 pr-4 border-r-2 border-slate-100">
                  <span className="text-[#4D4D4D] font-black text-xl">+91</span>
                </div>
              )}
              <input
                type="tel"
                autoFocus
                maxLength={step === 'MOBILE' ? 10 : 6}
                disabled={isLoading}
                value={step === 'MOBILE' ? mobile : otp}
                onChange={(e) => {
                  setError('');
                  const val = e.target.value.replace(/\D/g, '');
                  step === 'MOBILE' ? setMobile(val) : setOtp(val);
                }}
                className={`w-full ${step === 'MOBILE' ? 'pl-24' : 'text-center tracking-[0.6em] font-mono'} pr-8 py-6 bg-slate-50 border-2 border-slate-100 rounded-[2rem] focus:ring-4 focus:ring-[#F9D05F]/20 focus:border-[#F9D05F] focus:bg-white outline-none transition-all font-black text-2xl disabled:opacity-50`}
                placeholder={step === 'MOBILE' ? '00000 00000' : '------'}
              />
            </div>
            {error && (
              <div className="mt-4 flex items-center gap-2 text-red-500 bg-red-50 px-4 py-2 rounded-xl border border-red-100 animate-in slide-in-from-top-2">
                <p className="text-[10px] font-black uppercase tracking-tight italic">{error}</p>
              </div>
            )}

            {/* Recaptcha Container - Must be present when initializing verifier */}
            <div id="recaptcha-container"></div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-[#4D4D4D] text-[#F9D05F] py-6 rounded-[2rem] font-black text-xl flex items-center justify-center gap-4 hover:bg-black hover:scale-[1.02] active:scale-[0.98] transition-all shadow-[0_20px_40px_rgba(77,77,77,0.15)] disabled:opacity-50 disabled:hover:scale-100"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={28} />
            ) : (
              <>
                <span className="tracking-widest uppercase">{step === 'MOBILE' ? 'Generate OTP' : 'Authorize Session'}</span>
                <ArrowRight size={24} />
              </>
            )}
          </button>
        </form>

        {!configured && step === 'MOBILE' && (
          <button
            onClick={handleDemoLogin}
            className="mt-6 w-full py-4 rounded-2xl border-2 border-dashed border-amber-200 text-amber-600 font-black uppercase text-[10px] tracking-widest hover:bg-amber-50 transition-colors flex items-center justify-center gap-2"
          >
            <Zap size={14} /> Bypass for Demo (No Firebase Configured)
          </button>
        )}

        <div className="mt-12 flex items-center justify-center gap-2 text-[10px] font-black text-slate-300 uppercase tracking-widest">
          <ShieldCheck size={14} /> Encrypted Login via Solruf Cloud
        </div>
      </div>
    </div>
  );
};

export default LoginView;
