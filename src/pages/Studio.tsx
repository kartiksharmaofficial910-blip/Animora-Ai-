import React, { useState, useRef, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Stage, Layer, Line } from 'react-konva';
import { useAuth } from '../contexts/AuthContext';
import { db } from '../firebase';
import { doc, getDoc, collection, query, getDocs, setDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { handleFirestoreError, OperationType } from '../utils/firebaseErrorHandler';
import { ChevronLeft, PenTool, Eraser, Play, Wand2, Mic, Save, Layers, Undo2, Redo2, Settings, PanelRightClose, PanelRightOpen } from 'lucide-react';

export default function Studio() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  
  const [project, setProject] = useState<any>(null);
  const [frames, setFrames] = useState<any[]>([{ id: 'mock-1', lines: [] }]); // Simplified local state
  const [currentFrameIdx, setCurrentFrameIdx] = useState(0);
  const [tool, setTool] = useState<'pen' | 'eraser'>('pen');
  const [color, setColor] = useState('#ffffff');
  const [isPlaying, setIsPlaying] = useState(false);
  const [onionOpacity, setOnionOpacity] = useState(0.3);
  const [isSaving, setIsSaving] = useState(false);

  const [aiPrompt, setAiPrompt] = useState("");
  const [aiResult, setAiResult] = useState<any>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [sceneSuggestion, setSceneSuggestion] = useState<string>("");
  const [isGeneratingScene, setIsGeneratingScene] = useState(false);

  const [showSettings, setShowSettings] = useState(false);
  const [canvasWidth, setCanvasWidth] = useState(1024);
  const [canvasHeight, setCanvasHeight] = useState(576);
  const [canvasBgColor, setCanvasBgColor] = useState('#ffffff');
  const [isAIAgentCollapsed, setIsAIAgentCollapsed] = useState(false);

  // Canvas ref
  const isDrawing = useRef(false);

  // History tracking for undo/redo
  const historyRef = useRef<any[][]>([]);
  const historyStepRef = useRef<number>(-1);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const updateHistoryState = () => {
    setCanUndo(historyStepRef.current > 0);
    setCanRedo(historyStepRef.current < historyRef.current.length - 1);
  };

  const pushHistory = (newFrames: any[]) => {
    const step = historyStepRef.current;
    const newHistory = historyRef.current.slice(0, step + 1);
    newHistory.push(newFrames);
    historyRef.current = newHistory;
    historyStepRef.current = newHistory.length - 1;
    updateHistoryState();
  };

  const currentFramesRef = useRef(frames);
  useEffect(() => {
    currentFramesRef.current = frames;
  }, [frames]);

  const undo = () => {
    if (historyStepRef.current > 0) {
      historyStepRef.current -= 1;
      setFrames(historyRef.current[historyStepRef.current]);
      updateHistoryState();
    }
  };

  const redo = () => {
    if (historyStepRef.current < historyRef.current.length - 1) {
      historyStepRef.current += 1;
      setFrames(historyRef.current[historyStepRef.current]);
      updateHistoryState();
    }
  };

  useEffect(() => {
    if (!user || !projectId) return;
    const fetchProject = async () => {
      try {
        const snap = await getDoc(doc(db, 'projects', projectId));
        if (snap.exists()) {
          const data = snap.data();
          setProject({ id: snap.id, ...data });
          if (data.width) setCanvasWidth(data.width);
          if (data.height) setCanvasHeight(data.height);
          if (data.bgColor) setCanvasBgColor(data.bgColor);
          // Fetch frames
          const framesSnap = await getDocs(query(collection(db, `projects/${projectId}/frames`)));
          if (!framesSnap.empty) {
             const loadedFrames = framesSnap.docs.map(f => ({ id: f.id, ...f.data() })).sort((a: any, b: any) => a.index - b.index);
             const parsed = loadedFrames.map(f => ({ ...f, lines: JSON.parse(f.data) }));
             setFrames(parsed);
             pushHistory(parsed);
          } else {
             // Create initial frame
             const newId = await saveFrame(0, []);
             if (newId) {
               const startFrames = [{ id: newId, lines: [] }];
               setFrames(startFrames);
               pushHistory(startFrames);
             }
          }
        }
      } catch (e) {
        handleFirestoreError(e, OperationType.GET, `projects/${projectId}`);
      }
    };
    fetchProject();
  }, [user, projectId]);

  const saveFrame = async (index: number, lines: any[]) => {
    try {
      const frameRef = doc(collection(db, `projects/${projectId}/frames`));
      await setDoc(frameRef, {
        projectId,
        index,
        data: JSON.stringify(lines),
        updatedAt: serverTimestamp()
      });
      return frameRef.id;
    } catch(e) {
      handleFirestoreError(e, OperationType.CREATE, `projects/${projectId}/frames`);
    }
  };

  const handleSaveProject = async () => {
    if (!projectId) return;
    setIsSaving(true);
    try {
      // 1. Update project updatedAt & settings
      await updateDoc(doc(db, 'projects', projectId), {
        updatedAt: serverTimestamp(),
        width: canvasWidth,
        height: canvasHeight,
        bgColor: canvasBgColor
      });
      
      // 2. Save all frames
      const updatedFrames = await Promise.all(frames.map(async (f, idx) => {
        if (f.id && !f.id.startsWith('mock-')) {
          const frameRef = doc(db, `projects/${projectId}/frames`, f.id);
          await updateDoc(frameRef, {
            index: idx,
            data: JSON.stringify(f.lines),
            updatedAt: serverTimestamp()
          });
          return { ...f, index: idx };
        } else {
          // New frame
          const frameRef = doc(collection(db, `projects/${projectId}/frames`));
          await setDoc(frameRef, {
            projectId,
            index: idx,
            data: JSON.stringify(f.lines),
            updatedAt: serverTimestamp()
          });
          return { ...f, id: frameRef.id, index: idx };
        }
      }));
      
      setFrames(updatedFrames);
    } catch (e: any) {
      console.error(e);
      alert("Failed to save project");
    } finally {
      setIsSaving(false);
    }
  };

  const handleMouseDown = (e: any) => {
    isDrawing.current = true;
    const pos = e.target.getStage().getPointerPosition();
    const newLines = [...frames[currentFrameIdx].lines, { tool, color, points: [pos.x, pos.y] }];
    updateCurrentFrameLines(newLines);
  };

  const handleMouseMove = (e: any) => {
    if (!isDrawing.current) return;
    const stage = e.target.getStage();
    const point = stage.getPointerPosition();
    const currentLines = frames[currentFrameIdx].lines;
    const lastLine = { ...currentLines[currentLines.length - 1] };
    lastLine.points = lastLine.points.concat([point.x, point.y]);
    currentLines.splice(currentLines.length - 1, 1, lastLine);
    updateCurrentFrameLines(currentLines.concat());
  };

  const handleMouseUp = () => {
    if (isDrawing.current) {
      isDrawing.current = false;
      pushHistory(currentFramesRef.current);
    }
  };

  const updateCurrentFrameLines = (lines: any[]) => {
    const newFrames = [...frames];
    newFrames[currentFrameIdx] = { ...newFrames[currentFrameIdx], lines };
    setFrames(newFrames);
  };

  const addFrame = () => {
    const newFrames = [...frames, { lines: [] }];
    setFrames(newFrames);
    setCurrentFrameIdx(newFrames.length - 1);
    pushHistory(newFrames);
  };

  const duplicateFrame = () => {
    if (frames.length === 0 || currentFrameIdx < 0 || currentFrameIdx >= frames.length) return;
    const currentFrame = frames[currentFrameIdx];
    const clonedLines = currentFrame.lines.map((line: any) => ({
      ...line,
      points: [...line.points]
    }));

    const newFrames = [...frames];
    newFrames.splice(currentFrameIdx + 1, 0, { lines: clonedLines });
    setFrames(newFrames);
    setCurrentFrameIdx(currentFrameIdx + 1);
    pushHistory(newFrames);
  };

  const generateAIStory = async () => {
     if (!aiPrompt) return;
     setIsGenerating(true);
     try {
       const res = await fetch('/api/ai/story', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: aiPrompt })
       });
       const data = await res.json();
       if (!res.ok) {
         throw new Error(data.error || 'Failed to generate story');
       }
       if (data.result) {
         setAiResult(JSON.parse(data.result));
       }
     } catch (e: any) {
       console.error("Story Gen Error:", e);
       alert(e.message);
     }
     setIsGenerating(false);
  };

  const generateScene = async () => {
     if (!aiPrompt) return;
     setIsGeneratingScene(true);
     try {
       const res = await fetch('/api/ai/scene', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ prompt: aiPrompt, fps: project?.fps, title: project?.title })
       });
       const data = await res.json();
       if (!res.ok) {
         throw new Error(data.error || 'Failed to generate scene');
       }
       if (data.result) {
         const parsed = JSON.parse(data.result);
         setSceneSuggestion(parsed.suggestion);
       }
     } catch (e: any) {
       console.error("Scene Gen Error:", e);
       alert(e.message);
     }
     setIsGeneratingScene(false);
  };

  const generateVoice = async (text: string) => {
    try {
       const res = await fetch('/api/ai/voice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text })
       });
       const data = await res.json();
       if (!res.ok) {
         throw new Error(data.error || 'Failed to generate voice');
       }
       if (data.audio) {
         const binary = atob(data.audio);
         const array = new Uint8Array(binary.length);
         for(let i=0; i<binary.length; i++) array[i] = binary.charCodeAt(i);
         const blob = new Blob([array], {type: 'audio/wav'});
         const url = URL.createObjectURL(blob);
         const audio = new Audio(url);
         audio.play();
       }
    } catch (e: any) {
       console.error("Voice Gen Error:", e);
       alert(e.message);
    }
  };

  // Simplified playback
  useEffect(() => {
    if (isPlaying) {
      let frame = 0;
      const interval = setInterval(() => {
        setCurrentFrameIdx(frame);
        frame = (frame + 1) % frames.length;
      }, 1000 / (project?.fps || 12));
      return () => clearInterval(interval);
    }
  }, [isPlaying, frames.length, project?.fps]);

  if (!project) return <div className="h-screen w-screen bg-[#050505] text-white flex items-center justify-center">Loading Studio...</div>;

  return (
    <div className="h-screen w-screen flex flex-col bg-base text-white font-sans overflow-hidden">
      {/* Topbar */}
      <header className="h-14 border-b border-border bg-surface flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-4">
          <button onClick={() => navigate('/dashboard')} className="p-2 hover:bg-base rounded-md transition-colors"><ChevronLeft className="w-5 h-5"/></button>
          <div className="font-medium">{project.title}</div>
        </div>
        <div className="flex items-center gap-2">
           <button onClick={undo} disabled={!canUndo} className="p-2 hover:bg-base rounded-md transition-colors disabled:opacity-50" title="Undo">
             <Undo2 className="w-5 h-5"/>
           </button>
           <button onClick={redo} disabled={!canRedo} className="p-2 hover:bg-base rounded-md transition-colors disabled:opacity-50" title="Redo">
             <Redo2 className="w-5 h-5"/>
           </button>
           <div className="w-px h-6 bg-border mx-2"></div>
           <button onClick={() => setShowSettings(true)} className="p-2 hover:bg-base rounded-md transition-colors" title="Settings">
             <Settings className="w-5 h-5"/>
           </button>
           <button onClick={handleSaveProject} disabled={isSaving} className="flex items-center gap-2 px-3 py-1.5 text-sm bg-base border border-border rounded-md hover:bg-surface-hover transition-colors disabled:opacity-50">
             <Save className="w-4 h-4"/> {isSaving ? 'Saving...' : 'Save'}
           </button>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden">
        {/* Toolbar */}
        <aside className="w-16 border-r border-border bg-surface flex flex-col items-center py-4 gap-4 shrink-0">
          <ToolButton active={tool === 'pen'} onClick={() => setTool('pen')} icon={<PenTool className="w-5 h-5" />} />
          <ToolButton active={tool === 'eraser'} onClick={() => setTool('eraser')} icon={<Eraser className="w-5 h-5" />} />
          <div className="w-8 h-px bg-border my-2" />
          <input type="color" value={color} onChange={(e) => setColor(e.target.value)} className="w-8 h-8 rounded cursor-pointer bg-transparent border-0" />
        </aside>

        {/* Canvas Area */}
        <main className="flex-1 flex flex-col items-center justify-center bg-[#0a0a0a] relative overflow-auto p-8">
           <div className="shadow-2xl" style={{ width: canvasWidth, height: canvasHeight, backgroundColor: canvasBgColor }}>
             <Stage width={canvasWidth} height={canvasHeight} onMouseDown={handleMouseDown} onMousemove={handleMouseMove} onMouseup={handleMouseUp} onTouchStart={handleMouseDown} onTouchMove={handleMouseMove} onTouchEnd={handleMouseUp}>
                <Layer>
                  {/* Render onion skin (previous frame) */}
                  {currentFrameIdx > 0 && onionOpacity > 0 && frames[currentFrameIdx - 1]?.lines.map((line: any, i: number) => (
                    <Line key={`onion-${i}`} points={line.points} stroke={line.color} strokeWidth={3} tension={0.5} lineCap="round" lineJoin="round" globalCompositeOperation="source-over" opacity={onionOpacity} />
                  ))}
                  {/* Current frame lines */}
                  {frames[currentFrameIdx]?.lines.map((line: any, i: number) => (
                    <Line key={i} points={line.points} stroke={line.color} strokeWidth={tool === 'eraser' ? 20 : 3} tension={0.5} lineCap="round" lineJoin="round" globalCompositeOperation={line.tool === 'eraser' ? 'destination-out' : 'source-over'} />
                  ))}
                </Layer>
             </Stage>
           </div>
        </main>

        {/* Right Panel (AI Agent) */}
        <aside className={`${isAIAgentCollapsed ? 'w-12 items-center' : 'w-72'} border-l border-border bg-surface flex flex-col shrink-0 transition-all duration-300`}>
           <div className={`h-12 border-b border-border flex items-center ${isAIAgentCollapsed ? 'justify-center px-2' : 'px-4 justify-between'} font-semibold text-sm shrink-0`}>
             {!isAIAgentCollapsed && (
               <div className="flex items-center gap-2">
                 <Wand2 className="w-4 h-4 text-accent-neon" />
                 AI Story Agent
               </div>
             )}
             <button onClick={() => setIsAIAgentCollapsed(!isAIAgentCollapsed)} className="p-1.5 hover:bg-base rounded-md text-gray-400 hover:text-white transition-colors">
               {isAIAgentCollapsed ? <PanelRightOpen className="w-4 h-4" /> : <PanelRightClose className="w-4 h-4" />}
             </button>
           </div>
           {!isAIAgentCollapsed && (
             <div className="flex-1 overflow-auto p-4 space-y-4">
             <div className="space-y-2">
               <label className="text-xs text-gray-400">What do you want to animate?</label>
               <textarea value={aiPrompt} onChange={e=>setAiPrompt(e.target.value)} placeholder="A ninja cat fighting a robot..." className="w-full bg-[#050505] border border-border rounded-lg p-3 text-sm min-h-[100px] resize-none focus:outline-none focus:border-accent" />
               <div className="flex gap-2">
                 <button onClick={generateAIStory} disabled={isGenerating || isGeneratingScene} className="flex-1 py-2 bg-accent hover:bg-accent-hover text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                   {isGenerating ? 'Wait...' : 'Gen Story'}
                 </button>
                 <button onClick={generateScene} disabled={isGenerating || isGeneratingScene} className="flex-1 py-2 bg-surface hover:bg-surface-hover text-white border border-border rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
                   {isGeneratingScene ? 'Wait...' : 'Suggest Scene'}
                 </button>
               </div>
             </div>

             {sceneSuggestion && (
               <div className="mt-4 p-3 border border-accent/20 bg-accent/5 rounded-lg relative group">
                 <h4 className="text-[10px] font-semibold uppercase text-accent-neon mb-1 tracking-wider">Scene Suggestion</h4>
                 <p className="text-xs text-gray-300 leading-relaxed">{sceneSuggestion}</p>
                 <button onClick={() => setSceneSuggestion("")} className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-[10px] text-gray-500 hover:text-white uppercase transition-all">Dismiss</button>
               </div>
             )}

             {aiResult && (
               <div className="mt-6 space-y-4">
                 <div className="p-3 bg-[#050505] border border-border rounded-lg">
                   <h4 className="font-semibold text-accent-neon mb-1">{aiResult.title}</h4>
                   <p className="text-xs text-gray-400">{aiResult.scenes?.[0]}</p>
                 </div>
                 {aiResult.dialogue && (
                   <div className="space-y-2">
                     <p className="text-xs font-semibold uppercase text-gray-500">Dialogue lines</p>
                     {Array.isArray(aiResult.dialogue) ? aiResult.dialogue.map((d: any, idx: number) => (
                       <div key={idx} className="p-2 border border-border bg-base rounded-md text-xs flex justify-between items-center group">
                         <span><strong className="text-gray-300">{d.character}:</strong> {d.text}</span>
                         <button onClick={() => generateVoice(d.text)} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-accent/20 text-accent rounded transition-all"><Mic className="w-3 h-3" /></button>
                       </div>
                     )) : (
                        <div className="p-2 border border-border bg-base rounded-md text-xs flex justify-between items-center group">
                          <span>{aiResult.dialogue}</span>
                          <button onClick={() => generateVoice(aiResult.dialogue)} className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-accent/20 text-accent rounded transition-all"><Mic className="w-3 h-3" /></button>
                        </div>
                     )}
                   </div>
                 )}
               </div>
             )}
           </div>
           )}
        </aside>
      </div>

      {/* Timeline (Bottom) */}
      <footer className="h-48 border-t border-border bg-surface flex flex-col shrink-0">
         <div className="h-10 border-b border-border flex items-center px-4 gap-4 bg-[#050505]">
           <button onClick={() => setIsPlaying(!isPlaying)} className={`p-1.5 rounded-md ${isPlaying ? 'bg-red-500/20 text-red-500' : 'bg-surface hover:bg-surface-hover text-white'}`}><Play className="w-4 h-4" /></button>
           <div className="text-xs font-mono text-gray-500">FPS: {project.fps}</div>
           
           <div className="flex items-center gap-2 ml-4">
             <span className="text-xs font-mono text-gray-500">Onion Skin:</span>
             <input 
               type="range" 
               min="0" 
               max="1" 
               step="0.05" 
               value={onionOpacity} 
               onChange={(e) => setOnionOpacity(parseFloat(e.target.value))} 
               className="w-24 accent-accent cursor-pointer" 
             />
           </div>

           <div className="flex items-center gap-2 ml-auto">
             <button onClick={duplicateFrame} className="text-xs font-medium px-3 py-1.5 bg-surface border border-border rounded hover:bg-surface-hover">Duplicate Frame</button>
             <button onClick={addFrame} className="text-xs font-medium px-3 py-1.5 bg-accent text-white border border-transparent rounded hover:bg-accent-hover">Add Frame</button>
           </div>
         </div>
         <div className="flex-1 flex px-4 items-center gap-2 overflow-x-auto">
           {frames.map((_, idx) => (
             <div 
               key={idx} 
               onClick={() => setCurrentFrameIdx(idx)}
               className={`w-24 h-24 rounded-md border-2 shrink-0 cursor-pointer bg-white transition-all flex items-center justify-center ${idx === currentFrameIdx ? 'border-accent shadow-[0_0_15px_rgba(168,85,247,0.4)]' : 'border-transparent opacity-50 hover:opacity-100'}`}
             >
               <span className="text-xs text-gray-400 font-mono">#{idx+1}</span>
             </div>
           ))}
         </div>
      </footer>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-border w-full max-w-md rounded-xl shadow-2xl p-6 relative">
             <button onClick={() => setShowSettings(false)} className="absolute top-4 right-4 text-gray-500 hover:text-white">✕</button>
             <h2 className="text-xl font-semibold mb-6">Project Settings</h2>
             
             <div className="space-y-4">
               <div>
                  <label className="text-sm text-gray-400 block mb-1">Canvas Width</label>
                  <input type="number" value={canvasWidth} onChange={e => setCanvasWidth(Number(e.target.value))} className="w-full bg-[#050505] border border-border rounded px-3 py-2 text-sm focus:border-accent outline-none" />
               </div>
               <div>
                  <label className="text-sm text-gray-400 block mb-1">Canvas Height</label>
                  <input type="number" value={canvasHeight} onChange={e => setCanvasHeight(Number(e.target.value))} className="w-full bg-[#050505] border border-border rounded px-3 py-2 text-sm focus:border-accent outline-none" />
               </div>
               <div>
                  <label className="text-sm text-gray-400 block mb-1">Background Color</label>
                  <div className="flex items-center gap-2">
                    <input type="color" value={canvasBgColor} onChange={e => setCanvasBgColor(e.target.value)} className="w-8 h-8 rounded shrink-0 bg-transparent border-0 cursor-pointer" />
                    <input type="text" value={canvasBgColor} onChange={e => setCanvasBgColor(e.target.value)} className="flex-1 bg-[#050505] border border-border rounded px-3 py-2 text-sm focus:border-accent outline-none uppercase" />
                  </div>
               </div>
               <div className="pt-4 border-t border-border mt-4">
                  <h3 className="text-sm font-medium mb-3">Export Options</h3>
                  <button onClick={() => {
                     const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({
                       title: project?.title,
                       fps: project?.fps,
                       width: canvasWidth,
                       height: canvasHeight,
                       bgColor: canvasBgColor,
                       frames: frames.map(f => f.lines)
                     }));
                     const downloadAnchorNode = document.createElement('a');
                     downloadAnchorNode.setAttribute("href", dataStr);
                     downloadAnchorNode.setAttribute("download", (project?.title || 'project') + ".json");
                     document.body.appendChild(downloadAnchorNode);
                     downloadAnchorNode.click();
                     downloadAnchorNode.remove();
                  }} className="w-full text-sm py-2 px-4 bg-base border border-border rounded-lg hover:bg-surface-hover transition-colors">
                     Export Project Data (JSON)
                  </button>
               </div>
            </div>
            
            <div className="mt-6 flex justify-end">
               <button onClick={() => setShowSettings(false)} className="px-4 py-2 bg-accent text-white rounded-lg text-sm font-medium hover:bg-accent-hover transition-colors">Done</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToolButton({ active, icon, onClick }: { active: boolean, icon: React.ReactNode, onClick: () => void }) {
  return (
    <button onClick={onClick} className={`p-3 rounded-xl transition-all ${active ? 'bg-accent text-white shadow-lg shadow-accent/20' : 'text-gray-400 hover:text-white hover:bg-base'}`}>
      {icon}
    </button>
  );
}
