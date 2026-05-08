import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Wand2, Play, Mic, Cloud, ArrowRight, Zap, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export default function LandingPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const handleCTA = async () => {
    if (user) {
      navigate('/dashboard');
    } else {
      await login();
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-base text-white font-sans overflow-x-hidden selection:bg-accent selection:text-white">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-base/80 backdrop-blur-md border-b border-border/50">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xl font-display font-bold tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-accent to-accent-neon flex items-center justify-center">
              <Play className="w-4 h-4 text-white fill-white" />
            </div>
            Animora<span className="text-accent-neon">AI</span>
          </div>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-400">
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a href="#pricing" className="hover:text-white transition-colors">Pricing</a>
            <a href="#community" className="hover:text-white transition-colors">Community</a>
          </div>
          <button 
            onClick={handleCTA}
            className="px-5 py-2.5 rounded-full bg-white text-black text-sm font-semibold hover:bg-gray-100 transition-all hover:scale-105 active:scale-95"
          >
            {user ? 'Go to Dashboard' : 'Start Creating'}
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <main className="relative pt-40 pb-20 px-6">
        {/* Glow Effects */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-accent/20 blur-[120px] rounded-full pointer-events-none" />
        
        <div className="max-w-5xl mx-auto text-center space-y-10 relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-accent/30 bg-accent/10 text-accent text-sm font-medium"
          >
            <SparklesIcon className="w-4 h-4" />
            <span>The future of 2D animation is here</span>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="text-6xl md:text-8xl font-display font-medium tracking-tight leading-[0.95]"
          >
            Animate your <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-accent to-accent-neon">
              imagination with AI.
            </span>
          </motion.h1>
          
          <motion.p 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-xl text-gray-400 max-w-2xl mx-auto leading-relaxed"
          >
            A modern, web-based 2D animation platform where you can draw, animate, and generate stories or voiceovers instantly using AI.
          </motion.p>
          
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4"
          >
            <button 
              onClick={handleCTA}
              className="group flex items-center gap-2 px-8 py-4 rounded-full bg-accent hover:bg-accent-hover text-white text-lg font-medium transition-all hover:scale-105 active:scale-95"
            >
              Start Free Trial
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </button>
            <button className="px-8 py-4 rounded-full border border-border text-white text-lg font-medium hover:bg-surface transition-all">
              Watch Demo
            </button>
          </motion.div>
        </div>

        {/* Hero Visual */}
        <motion.div 
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 0.7 }}
          className="max-w-6xl mx-auto mt-20 relative"
        >
          <div className="aspect-[16/9] rounded-2xl border border-border/80 bg-surface/50 backdrop-blur-sm overflow-hidden flex flex-col shadow-2xl shadow-accent/10">
             {/* Mock Studio UI */}
             <div className="h-12 border-b border-border flex items-center px-4 gap-4 flex-shrink-0">
               <div className="flex gap-1.5">
                 <div className="w-3 h-3 rounded-full bg-red-500/80" />
                 <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                 <div className="w-3 h-3 rounded-full bg-green-500/80" />
               </div>
               <div className="h-6 w-px bg-border mx-2" />
               <div className="flex gap-2">
                 <div className="w-8 h-8 rounded object-cover bg-border flex items-center justify-center text-xs">🛠️</div>
                 <div className="w-8 h-8 rounded object-cover bg-border flex items-center justify-center text-xs">✏️</div>
                 <div className="w-8 h-8 rounded object-cover bg-border flex items-center justify-center text-xs">🪄</div>
               </div>
             </div>
             <div className="flex-1 flex items-center justify-center bg-[#0a0a0a] relative">
                <div className="text-gray-600 font-mono text-sm">Canvas Preview</div>
                
                {/* AI Assistant Mock */}
                <div className="absolute right-6 bottom-6 w-64 bg-surface border border-accent/30 rounded-xl p-4 shadow-xl">
                  <div className="flex items-center gap-2 mb-3">
                    <Wand2 className="w-4 h-4 text-accent-neon" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-accent-neon">AI Agent</span>
                  </div>
                  <p className="text-xs text-gray-400 mb-3">"I generated a fighting scene dialogue. Want me to add voiceovers?"</p>
                  <button className="w-full py-1.5 rounded bg-accent/20 text-accent text-xs font-medium border border-accent/20">Apply Voices</button>
                </div>
             </div>
          </div>
        </motion.div>
      </main>

      {/* Feature Section */}
      <section id="features" className="py-32 px-6 bg-surface">
        <div className="max-w-7xl mx-auto space-y-20">
          <div className="text-center space-y-4">
            <h2 className="text-4xl md:text-5xl font-display font-medium tracking-tight">Everything a creator needs.</h2>
            <p className="text-gray-400 text-lg max-w-2xl mx-auto">Professional animation tools combined with next-generation AI agents to 10x your workflow.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            <FeatureCard 
              icon={<Play />}
              title="Animation Studio"
              desc="Frame-by-frame timeline, onion skinning, layers, and powerful brush engines."
            />
            <FeatureCard 
              icon={<Wand2 />}
              title="AI Story Agent"
              desc="Generate plots, character sheets, and dialogues. Never stare at a blank page again."
            />
            <FeatureCard 
              icon={<Mic />}
              title="AI Voiceovers"
              desc="Type dialogue and generate emotional voices for your characters with lip-sync capabilities."
            />
            <FeatureCard 
              icon={<Cloud />}
              title="Cloud Sync"
              desc="Work on desktop, tablet, or mobile. Auto-save ensures you never lose a frame."
            />
            <FeatureCard 
              icon={<Zap />}
              title="Smart Tweening"
              desc="Coming soon: AI-assisted in-between frames to make anmation smoother, faster."
            />
            <FeatureCard 
              icon={<Users />}
              title="Creator Hub"
              desc="Share your works, join weekly challenges, and build an audience."
            />
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="border-t border-border py-12 px-6">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-500">
          <div>© 2026 Animora AI. All rights reserved.</div>
          <div className="flex gap-6">
            <a href="#" className="hover:text-white transition-colors">Twitter</a>
            <a href="#" className="hover:text-white transition-colors">Discord</a>
            <a href="#" className="hover:text-white transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ icon, title, desc }: { icon: React.ReactNode, title: string, desc: string }) {
  return (
    <div className="p-8 rounded-2xl bg-base border border-border/50 hover:border-accent/30 transition-colors group">
      <div className="w-12 h-12 rounded-xl bg-surface flex items-center justify-center text-accent mb-6 group-hover:scale-110 group-hover:bg-accent/10 transition-all">
        {icon}
      </div>
      <h3 className="text-xl font-semibold mb-3">{title}</h3>
      <p className="text-gray-400 leading-relaxed text-sm">{desc}</p>
    </div>
  );
}

function SparklesIcon(props: any) {
  return (
    <svg fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" {...props}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
    </svg>
  );
}
