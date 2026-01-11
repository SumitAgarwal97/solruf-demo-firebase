
import React, { useState } from 'react';
import { UserProfile } from '../types';
import { User, Briefcase, MapPin, Check, Sun, Loader2 } from 'lucide-react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface Props {
  initialData: any;
  onNext: (data: UserProfile) => void;
}

const ProfileCreationView: React.FC<Props> = ({ initialData, onNext }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<UserProfile>({
    businessName: initialData?.businessName || '',
    contactPerson: '',
    mobile: initialData?.mobile || '',
    gstNumber: initialData?.gstNumber || '',
    experienceYears: 1,
    services: [],
    location: '',
    bio: ''
  });

  const handleToggleService = (service: string) => {
    setFormData(prev => ({
      ...prev,
      services: prev.services.includes(service)
        ? prev.services.filter(s => s !== service)
        : [...prev.services, service]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      if (isSupabaseConfigured()) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          const { error } = await supabase
            .from('profiles')
            .upsert({
              id: user.id,
              business_name: formData.businessName,
              contact_person: formData.contactPerson,
              mobile: formData.mobile,
              gst_number: formData.gstNumber,
              experience_years: formData.experienceYears,
              location: formData.location,
              bio: formData.bio,
              services: formData.services,
              updated_at: new Date().toISOString()
            });
          if (error) throw error;
        }
      }
      onNext(formData);
    } catch (err) {
      console.error(err);
      onNext(formData); 
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white p-8 md:p-12 rounded-[3.5rem] shadow-2xl border border-slate-50 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-[#F9D05F]/5 rounded-full -mr-32 -mt-32"></div>
        <div className="flex items-center gap-4 mb-10">
           <div className="w-16 h-16 bg-[#F9D05F] rounded-2xl flex items-center justify-center text-[#4D4D4D] shadow-xl shadow-[#F9D05F]/30">
              <Sun size={32} strokeWidth={2.5} />
           </div>
           <div>
              <h1 className="text-3xl md:text-4xl font-black text-[#4D4D4D] tracking-tighter uppercase leading-none">Vendor Profile</h1>
              <p className="text-slate-500 font-bold mt-1">Storing your expertise in Solruf Cloud.</p>
           </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-10">
          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Business Entity</label>
              <input type="text" readOnly value={formData.businessName} className="w-full px-6 py-4 bg-slate-100 border-2 border-slate-200 rounded-[1.25rem] text-slate-400 font-black uppercase italic" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Contact Person</label>
              <input required type="text" value={formData.contactPerson} onChange={e => setFormData({ ...formData, contactPerson: e.target.value })} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-[1.25rem] focus:ring-4 focus:ring-[#F9D05F]/30 focus:border-[#F9D05F] outline-none font-bold" placeholder="E.g. Rajesh Kumar" />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-8">
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Exp Years</label>
              <input type="number" min="0" value={formData.experienceYears} onChange={e => setFormData({ ...formData, experienceYears: parseInt(e.target.value) || 0 })} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-[1.25rem] focus:ring-4 focus:ring-[#F9D05F]/30 focus:border-[#F9D05F] outline-none font-bold" />
            </div>
            <div>
              <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-3">Primary City</label>
              <input required type="text" value={formData.location} onChange={e => setFormData({ ...formData, location: e.target.value })} className="w-full px-6 py-4 bg-slate-50 border-2 border-slate-100 rounded-[1.25rem] focus:ring-4 focus:ring-[#F9D05F]/30 focus:border-[#F9D05F] outline-none font-bold" placeholder="E.g. Ahmedabad" />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-5">Specializations</label>
            <div className="flex flex-wrap gap-4">
              {['On-grid Rooftop', 'Off-grid Energy', 'Solar Water Pump', 'Industrial Solar', 'Consulting'].map(service => (
                <button
                  key={service} type="button" onClick={() => handleToggleService(service)}
                  className={`px-6 py-3 rounded-[1.25rem] text-[10px] font-black transition-all border-2 uppercase tracking-widest ${formData.services.includes(service) ? 'bg-[#4D4D4D] border-[#4D4D4D] text-[#F9D05F]' : 'bg-white border-slate-100 text-slate-500 hover:border-slate-300'}`}
                >
                  {service}
                </button>
              ))}
            </div>
          </div>

          <button disabled={isLoading} type="submit" className="w-full bg-[#4D4D4D] text-[#F9D05F] py-6 rounded-[1.5rem] font-black text-xl hover:bg-[#333333] transition-all uppercase tracking-widest flex items-center justify-center gap-3">
            {isLoading ? <Loader2 className="animate-spin" /> : 'Go Live on Solruf'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ProfileCreationView;
