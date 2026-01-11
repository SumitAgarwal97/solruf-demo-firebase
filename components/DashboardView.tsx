
import React, { useState, useEffect } from 'react';
import { UserProfile, Project } from '../types';
import { Award, ShieldCheck, Plus, Image as ImageIcon, MapPin, Calendar, Trash2, X, Sun, HardHat, Loader2 } from 'lucide-react';
import { auth, db, storage } from '../lib/firebase';
import { collection, query, where, getDocs, addDoc, deleteDoc, doc, orderBy } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

interface Props {
  profile: UserProfile;
}

const DashboardView: React.FC<Props> = ({ profile }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [newProject, setNewProject] = useState({ name: '', capacity: '', location: '', file: null as File | null, preview: '' });

  useEffect(() => {
    fetchProjects();
  }, []);

  const fetchProjects = async () => {
    const user = auth.currentUser;
    if (user) {
      const q = query(
        collection(db, 'projects'),
        where('vendorId', '==', user.uid)
        // Note: orderBy requires an index if mixed with 'where'. 
        // For simplicity in this demo, we might sort client-side or assume index exists.
        // orderBy('createdAt', 'desc') 
      );

      const querySnapshot = await getDocs(q);
      const mappedProjects: Project[] = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          name: data.name,
          capacity: data.capacity,
          location: data.location,
          imageUrl: data.imageUrl,
          date: data.date
        };
      });
      setProjects(mappedProjects);
    }
  };

  const handleAddProject = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUploading(true);

    try {
      const user = auth.currentUser;
      if (!user) return;

      let imageUrl = '';
      if (newProject.file) {
        const fileExt = newProject.file.name.split('.').pop();
        const fileName = `${user.uid}-${Math.random()}.${fileExt}`;
        const storageRef = ref(storage, `portfolios/${fileName}`);

        await uploadBytes(storageRef, newProject.file);
        imageUrl = await getDownloadURL(storageRef);
      }

      await addDoc(collection(db, 'projects'), {
        vendorId: user.uid,
        name: newProject.name,
        capacity: newProject.capacity,
        location: newProject.location,
        imageUrl: imageUrl,
        date: new Date().toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }),
        createdAt: new Date().toISOString()
      });

      fetchProjects();
      setShowAddModal(false);
      setNewProject({ name: '', capacity: '', location: '', file: null, preview: '' });
    } catch (err) {
      console.error(err);
      alert("Error saving project: " + JSON.stringify(err));
    } finally {
      setIsUploading(false);
    }
  };

  const removeProject = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'projects', id));
      fetchProjects();
    } catch (err) {
      console.error("Error deleting project", err);
    }
  };

  return (
    <div className="space-y-12 pb-24">
      {/* Solruf Brand Header */}
      <div className="bg-white rounded-[3rem] shadow-2xl overflow-hidden border border-slate-100">
        <div className="h-48 bg-[#4D4D4D] relative overflow-hidden">
          <div className="absolute inset-0 opacity-10 flex flex-wrap gap-12 p-4">
            {[...Array(20)].map((_, i) => <Sun key={i} size={48} className="text-[#F9D05F]" />)}
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-[#4D4D4D] to-transparent" />
        </div>

        <div className="px-10 pb-12 -mt-20 relative z-10">
          <div className="flex flex-col md:flex-row md:items-end gap-8 mb-10">
            <div className="w-44 h-44 rounded-[2.5rem] bg-white p-4 shadow-2xl border border-slate-50 flex items-center justify-center">
              <div className="w-full h-full rounded-[2rem] bg-[#F8F9FA] flex items-center justify-center text-[#4D4D4D]">
                <Sun size={60} className="text-[#F9D05F]" />
              </div>
            </div>
            <div className="flex-1 pb-4">
              <h1 className="text-5xl font-black text-[#4D4D4D] tracking-tighter mb-2">{profile.businessName}</h1>
              <div className="flex items-center gap-6 text-slate-500 font-bold text-lg">
                <MapPin size={20} className="text-[#F9D05F]" /> {profile.location}
              </div>
            </div>
            <button onClick={() => setShowAddModal(true)} className="px-10 py-4 bg-[#F9D05F] text-[#4D4D4D] rounded-[1.5rem] font-black uppercase tracking-widest shadow-xl flex items-center gap-3">
              <Plus size={22} /> Add Project
            </button>
          </div>
        </div>
      </div>

      <section className="px-4">
        <h2 className="text-4xl font-black text-[#4D4D4D] mb-10 uppercase tracking-tighter flex items-center gap-4">
          <HardHat size={32} /> Project Gallery
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10">
          {projects.map((p) => (
            <div key={p.id} className="bg-white rounded-[2.5rem] shadow-2xl border border-slate-50 overflow-hidden group relative">
              <div className="h-64 bg-slate-100 overflow-hidden relative">
                {p.imageUrl ? <img src={p.imageUrl} className="w-full h-full object-cover" /> : <Sun className="m-auto h-full text-slate-200" size={60} />}
                <button onClick={() => removeProject(p.id)} className="absolute top-4 right-4 p-3 bg-white/90 rounded-2xl text-red-500 hover:bg-red-50"><Trash2 size={20} /></button>
              </div>
              <div className="p-8">
                <h4 className="font-black text-[#4D4D4D] text-2xl mb-4 uppercase truncate">{p.name}</h4>
                <div className="flex justify-between items-center">
                  <span className="text-xs font-black bg-[#F9D05F] px-3 py-1 rounded-full">{p.capacity} kW</span>
                  <span className="text-xs font-bold text-slate-400 uppercase">{p.date}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {showAddModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-8 bg-[#4D4D4D]/90 backdrop-blur-xl">
          <div className="bg-white w-full max-w-2xl rounded-[3.5rem] overflow-hidden p-10">
            <h3 className="text-3xl font-black text-[#4D4D4D] mb-8 uppercase">Post Installation</h3>
            <form onSubmit={handleAddProject} className="space-y-6">
              <div className="h-48 bg-slate-50 border-4 border-dashed rounded-3xl flex flex-col items-center justify-center cursor-pointer overflow-hidden" onClick={() => document.getElementById('file-in')?.click()}>
                {newProject.preview ? <img src={newProject.preview} className="w-full h-full object-cover" /> : <ImageIcon size={40} className="text-slate-300" />}
                <input id="file-in" type="file" hidden onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) setNewProject({ ...newProject, file: f, preview: URL.createObjectURL(f) });
                }} />
              </div>
              <input required placeholder="Project Name" className="w-full p-5 bg-slate-50 rounded-2xl font-bold" value={newProject.name} onChange={e => setNewProject({ ...newProject, name: e.target.value })} />
              <div className="grid grid-cols-2 gap-4">
                <input required placeholder="Capacity kW" type="number" className="w-full p-5 bg-slate-50 rounded-2xl font-bold" value={newProject.capacity} onChange={e => setNewProject({ ...newProject, capacity: e.target.value })} />
                <input required placeholder="Location" className="w-full p-5 bg-slate-50 rounded-2xl font-bold" value={newProject.location} onChange={e => setNewProject({ ...newProject, location: e.target.value })} />
              </div>
              <button disabled={isUploading} type="submit" className="w-full py-6 bg-[#4D4D4D] text-[#F9D05F] rounded-3xl font-black uppercase tracking-widest flex items-center justify-center gap-3">
                {isUploading ? <Loader2 className="animate-spin" /> : 'Publish to Solruf'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DashboardView;
