
import React, { useState, useEffect, useRef } from 'react';
import { Phone, ArrowRight, ShieldCheck, Loader2, MessageSquare, ArrowLeft } from 'lucide-react';
import { auth, isFirebaseConfigured } from '../lib/firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, ConfirmationResult } from 'firebase/auth';

interface Props {
  onNext: (mobile: string) => void;
}

declare global {
  interface Window {
    recaptchaVerifier: RecaptchaVerifier;
    grecaptcha: any;
  }
}

const OTP_RESEND_COOLDOWN = 60; // seconds

const LoginView: React.FC<Props> = ({ onNext }) => {
  const [step, setStep] = useState<'MOBILE' | 'OTP'>('MOBILE');
  const [mobile, setMobile] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const cooldownInterval = useRef<NodeJS.Timeout | null>(null);

  const configured = isFirebaseConfigured();

  // Initialize RecaptchaVerifier
  useEffect(() => {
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
        // Recaptcha likely already initialized
      }
    }

    return () => {
      if (step !== 'MOBILE' && window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.clear();
          window.recaptchaVerifier = null as any;
        } catch (e) {
          // Silent cleanup
        }
      }
    };
  }, [step, configured]);

  // Cooldown timer for OTP resend
  useEffect(() => {
    if (resendCooldown > 0) {
      cooldownInterval.current = setInterval(() => {
        setResendCooldown(prev => {
          if (prev <= 1) {
            if (cooldownInterval.current) clearInterval(cooldownInterval.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (cooldownInterval.current) clearInterval(cooldownInterval.current);
    };
  }, [resendCooldown]);

  const handleMobileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mobile.length !== 10) {
      setError('Enter a valid 10-digit mobile number');
      return;
    }

    if (!configured) {
      setError('Firebase is not configured. Please contact support.');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const appVerifier = window.recaptchaVerifier;
      // E.164 format for production - no spaces
      const phoneNumber = `+91${mobile}`;

      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier as RecaptchaVerifier);
      setConfirmationResult(confirmation);
      setStep('OTP');
      setResendCooldown(OTP_RESEND_COOLDOWN);
    } catch (err: any) {
      if (err.code === 'auth/invalid-app-credential') {
        setError("Domain not authorized. Please contact support.");
      } else if (err.code === 'auth/too-many-requests') {
        setError("Too many attempts. Please try again later.");
      } else {
        setError(err.message || 'Failed to send OTP. Please try again.');
      }

      // Reset recaptcha on error
      if (window.recaptchaVerifier) {
        try {
          window.recaptchaVerifier.render().then((widgetId: number) => {
            window.grecaptcha?.reset(widgetId);
          });
        } catch (e) {
          // Silent error handling
        }
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0) return;
    setStep('MOBILE');
    setOtp('');
    // User will need to click "Generate OTP" again
  };

  const handleOtpSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      setError('Please enter the 6-digit OTP');
      return;
    }

    if (!confirmationResult) {
      setError("Session expired. Please restart login.");
      return;
    }

    setIsLoading(true);
    try {
      await confirmationResult.confirm(otp);
      onNext(mobile);
    } catch (err: any) {
      if (err.code === 'auth/invalid-verification-code') {
        setError('Invalid OTP. Please check and try again.');
      } else if (err.code === 'auth/code-expired') {
        setError('OTP expired. Please request a new one.');
      } else {
        setError(err.message || 'Verification failed. Please try again.');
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

            {/* Recaptcha Container */}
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

        {step === 'OTP' && (
          <button
            onClick={handleResendOtp}
            disabled={resendCooldown > 0}
            className="mt-6 w-full py-3 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-[#4D4D4D] transition-colors disabled:opacity-50"
          >
            {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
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
