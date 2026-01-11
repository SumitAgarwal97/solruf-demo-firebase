
import React, { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';
import { ShieldCheck, Search, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';

interface Props {
  mobile: string;
  onNext: (data: { gstNumber: string; businessName: string }) => void;
  onReject: () => void;
}

const GstVerificationView: React.FC<Props> = ({ mobile, onNext, onReject }) => {
  const [gst, setGst] = useState('');
  const [status, setStatus] = useState<'IDLE' | 'CHECKING' | 'SUCCESS' | 'REJECTED'>('IDLE');
  const [error, setError] = useState('');

  const VALID_GST = '22AAAAA0000A1Z5';
  const INVALID_GST = '11BBBBB1111B1Z1';

  const verifyGst = async (e: React.FormEvent) => {
    e.preventDefault();
    if (gst.length < 15) {
      setError('GST length must be 15 digits');
      return;
    }

    setStatus('CHECKING');
    setError('');

    setTimeout(async () => {
      if (gst === VALID_GST) {
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
          const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: `The GST ${gst} is verified. Generate one premium business name for an Indian Solar Company. JSON: {"businessName": "name"}`,
            config: { responseMimeType: 'application/json' }
          });
          const result = JSON.parse(response.text || '{"businessName": "Solruf Authorized Hub"}');
          setStatus('SUCCESS');
          setTimeout(() => onNext({ gstNumber: gst, businessName: result.businessName }), 1500);
        } catch {
          onNext({ gstNumber: gst, businessName: "Solruf Elite Partner" });
        }
      } else if (gst === INVALID_GST) {
        setStatus('REJECTED');
        setError('GST flagged by Solruf Security Compliance.');
        setTimeout(() => onReject(), 3000);
      } else {
        setStatus('IDLE');
        setError('GST not found in database.');
      }
    }, 2800);
  };

  if (status === 'CHECKING') {
    return (
      <div className="max-w-md mx-auto mt-12 text-center">
        <div className="bg-white p-12 rounded-[3rem] shadow-2xl border border-slate-50 flex flex-col items-center">
          <div className="relative mb-10 w-24 h-24">
            <div className="absolute inset-0 bg-[#F9D05F] rounded-full animate-pulse blur-sm opacity-50"></div>
            <div className="absolute inset-0 flex items-center justify-center">
               <div className="relative w-12 h-12">
                  <div className="absolute w-10 h-10 bg-[#F9D05F] rounded-full top-1 left-1"></div>
                  {[...Array(8)].map((_, i) => (
                    <div 
                      key={i} 
                      className="absolute w-1.5 h-3 bg-[#F9D05F] rounded-full" 
                      style={{ 
                        transform: `rotate(${i * 45}deg) translateY(-10px)`,
                        transformOrigin: 'center 10px',
                        left: '50%',
                        marginLeft: '-0.75px'
                      }}
                    ></div>
                  ))}
               </div>
            </div>
            <div className="absolute inset-0 border-4 border-[#4D4D4D] border-t-transparent rounded-full animate-spin"></div>
          </div>
          <h2 className="text-3xl font-black text-[#4D4D4D] mb-3 uppercase tracking-tighter">Sun Scanner Active</h2>
          <p className="text-slate-500 font-bold italic">Deep-checking GST compliance via SOLRUF Trust Engine...</p>
        </div>
      </div>
    );
  }

  if (status === 'SUCCESS') {
    return (
      <div className="max-w-md mx-auto mt-12 text-center">
        <div className="bg-white p-12 rounded-[3rem] shadow-2xl border-4 border-emerald-50 flex flex-col items-center animate-in zoom-in duration-300">
          <div className="w-24 h-24 bg-emerald-100 rounded-full flex items-center justify-center mb-8 text-emerald-600">
            <CheckCircle2 size={56} strokeWidth={3} />
          </div>
          <h2 className="text-3xl font-black text-[#4D4D4D] mb-2 uppercase tracking-tight">Access Granted</h2>
          <p className="text-slate-500 font-bold uppercase tracking-widest text-xs">GST Credentials Verified</p>
        </div>
      </div>
    );
  }

  if (status === 'REJECTED') {
    return (
      <div className="max-w-md mx-auto mt-12 text-center">
        <div className="bg-white p-12 rounded-[3rem] shadow-2xl border-4 border-red-50 flex flex-col items-center animate-in shake duration-500">
          <div className="w-24 h-24 bg-red-100 rounded-full flex items-center justify-center mb-8 text-red-600">
            <XCircle size={56} strokeWidth={3} />
          </div>
          <h2 className="text-3xl font-black text-[#4D4D4D] mb-2 uppercase tracking-tight">Portal Locked</h2>
          <p className="text-red-500 font-black uppercase text-xs tracking-widest mb-6">{error}</p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="bg-red-500 h-full animate-[progress_3s_linear]"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto mt-12">
      <div className="bg-white p-12 rounded-[3rem] shadow-2xl border border-slate-50 relative overflow-hidden">
         <div className="absolute top-0 right-0 w-32 h-32 bg-[#F9D05F]/5 rounded-full -mr-16 -mt-16"></div>
        <div className="w-16 h-16 bg-[#F9D05F]/20 rounded-2xl flex items-center justify-center mb-8 text-[#4D4D4D]">
          <ShieldCheck size={36} strokeWidth={2.5} />
        </div>
        <h1 className="text-4xl font-black text-[#4D4D4D] tracking-tighter mb-2 uppercase">GST Check</h1>
        <p className="text-slate-500 font-bold mb-10">Verification is mandatory for Solruf Partners.</p>

        <form onSubmit={verifyGst} className="space-y-8">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">15-Digit GSTIN</label>
            <input
              type="text"
              maxLength={15}
              value={gst}
              onChange={(e) => {
                setError('');
                setGst(e.target.value.toUpperCase());
              }}
              className="w-full px-5 py-5 bg-slate-50 border-2 border-slate-100 rounded-[1.5rem] focus:ring-4 focus:ring-[#F9D05F]/30 focus:border-[#F9D05F] outline-none transition-all font-mono uppercase text-2xl font-black tracking-[0.2em]"
              placeholder="00XXXXX0000X0X0"
            />
            {error && (
              <div className="mt-5 p-4 bg-red-50 border border-red-100 rounded-2xl flex items-center gap-3 text-red-600">
                <AlertCircle size={20} />
                <p className="text-xs font-black uppercase tracking-tight">{error}</p>
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full bg-[#4D4D4D] text-white py-5 rounded-[1.5rem] font-black text-lg shadow-2xl hover:bg-[#333333] transition-all uppercase tracking-[0.1em]"
          >
            Authenticate
          </button>
        </form>

        <div className="mt-10 p-5 bg-slate-50 rounded-2xl border-2 border-slate-100 space-y-2">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Sandbox Credentials:</p>
            <p className="text-xs font-bold text-slate-600 flex justify-between">Success: <code className="bg-emerald-50 text-emerald-700 px-1">{VALID_GST}</code></p>
            <p className="text-xs font-bold text-slate-600 flex justify-between">Reject: <code className="bg-red-50 text-red-700 px-1">{INVALID_GST}</code></p>
        </div>
      </div>
    </div>
  );
};

export default GstVerificationView;
