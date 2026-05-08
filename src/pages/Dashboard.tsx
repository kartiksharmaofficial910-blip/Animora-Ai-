import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { collection, query, where, getDocs, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { Plus, Search, LogOut, Video, LayoutTemplate } from 'lucide-react';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrorHandler';

export default function Dashboard() {
  const { user, userData, logout } = useAuth();
  const navigate = useNavigate();
  const [projects, setProjects] = useState<any[]>([]);

  useEffect(() => {
    if (!user) return;
    const fetchProjects = async () => {
      try {
        const q = query(collection(db, 'projects'), where('ownerId', '==', user.uid));
        const snap = await getDocs(q);
        setProjects(snap.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      } catch (e) {
        handleFirestoreError(e, OperationType.LIST, 'projects');
      }
    };
    fetchProjects();
  }, [user]);

  const handleCreateProject = async () => {
    if (!user) return;
    try {
      const newProjRef = await addDoc(collection(db, 'projects'), {
        ownerId: user.uid,
        title: 'Untitled Animation',
        thumbnail: '',
        fps: 12,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        isPublic: false
      });
      navigate(`/studio/${newProjRef.id}`);
    } catch (e) {
      handleFirestoreError(e, OperationType.CREATE, 'projects');
    }
  };

  return (
    <div className="min-h-screen bg-base text-white font-sans flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 border-r border-border bg-surface p-6 flex flex-col gap-8">
        <div className="flex items-center gap-2 text-xl font-display font-bold">
           Animora<span className="text-accent-neon">AI</span>
        </div>

        <nav className="flex flex-col gap-2 flex-1">
          <NavItem icon={<LayoutTemplate className="w-4 h-4" />} label="Projects" active />
          <NavItem icon={<Search className="w-4 h-4" />} label="Community" />
          <NavItem icon={<Video className="w-4 h-4" />} label="Presets" />
        </nav>

        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-base border border-border">
            <div className="text-xs font-semibold uppercase text-gray-500 mb-1">Plan</div>
            <div className="flex justify-between items-end">
               <span className="font-medium text-sm capitalize">{userData?.subscriptionPlan || 'Free'}</span>
               {userData?.subscriptionPlan === 'free' && <a href="#" className="text-xs text-accent">Upgrade</a>}
            </div>
          </div>
          <button onClick={logout} className="flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors">
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-8 space-y-10">
        <div className="flex items-center justify-between">
           <h1 className="text-3xl font-display font-semibold">Your Projects</h1>
           <button onClick={handleCreateProject} className="flex items-center gap-2 bg-accent hover:bg-accent-hover text-white px-5 py-2.5 rounded-full text-sm font-medium transition-colors">
             <Plus className="w-4 h-4" />
             New Project
           </button>
        </div>

        {projects.length === 0 ? (
          <div className="h-64 rounded-2xl border border-dashed border-border flex flex-col items-center justify-center gap-4 text-gray-400">
            <Video className="w-8 h-8 opacity-50" />
            <p>No projects yet. Start animating!</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
             {projects.map(p => (
               <div key={p.id} onClick={() => navigate(`/studio/${p.id}`)} className="group cursor-pointer">
                 <div className="aspect-[4/3] rounded-xl bg-surface border border-border overflow-hidden mb-3 relative">
                   {p.thumbnail ? <img src={p.thumbnail} alt="" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-gray-600"><Video className="w-8 h-8" /></div>}
                   <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                     <span className="bg-white text-black px-4 py-2 rounded-full text-xs font-semibold">Open</span>
                   </div>
                 </div>
                 <h3 className="font-medium truncate">{p.title}</h3>
                 <p className="text-xs text-gray-500 mt-1">{p.fps} fps • {new Date(p.createdAt?.toMillis() || Date.now()).toLocaleDateString()}</p>
               </div>
             ))}
          </div>
        )}
      </main>
    </div>
  );
}

function NavItem({ icon, label, active }: { icon: React.ReactNode, label: string, active?: boolean }) {
  return (
    <button className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition-colors ${active ? 'bg-accent/10 border border-accent/20 text-accent' : 'text-gray-400 hover:text-white hover:bg-base'}`}>
      {icon}
      {label}
    </button>
  );
}
