
import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useParams } from 'react-router-dom';
import { 
  ChevronRight, 
  ChevronDown, 
  PlayCircle, 
  Folder as FolderIcon, 
  BookOpen, 
  Menu, 
  X, 
  ArrowLeft, 
  ArrowRight,
  FileText,
  Sparkles,
  Terminal,
  Clock,
  CheckCircle2,
  Trophy,
  Layout,
  Cpu,
  Target,
  BarChart3,
  Activity,
  GraduationCap,
  Loader2
} from 'lucide-react';

/**
 * FDE LEARNING MANAGEMENT SYSTEM (LMS)
 * Premium interface for high-performance curriculum delivery and technical lesson distillation.
 */

// --- Helpers ---

const flattenVideos = (items) => {
  let videos = [];
  if (!items) return videos;
  
  const processItems = (currentItems) => {
    currentItems.forEach(item => {
      if (item.type === 'video') {
        videos.push({
          ...item,
          flatIndex: videos.length,
          videoId: item.video?.videoId || item.videoId,
          // Prioritize the deep summary from the video object if available
          summary: item.video?.summary || item.summary || ""
        });
      } else if (item.items) {
        processItems(item.items);
      }
    });
  };
  
  processItems(items);
  return videos;
};

const findPath = (items, targetId, currentPath = []) => {
  if (!items) return null;
  for (const item of items) {
    const newPath = [...currentPath, { id: item.id, title: item.title }];
    if (item.id === targetId) return newPath;
    if (item.items) {
      const found = findPath(item.items, targetId, newPath);
      if (found) return found;
    }
  }
  return null;
};

const Course = () => {
  const { courseId } = useParams();
  const [course, setCourse] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeVideo, setActiveVideo] = useState(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [expandedNodes, setExpandedNodes] = useState({});
  const summaryScrollRef = useRef(null);

  // Initialize LMS Curriculum
  useEffect(() => {
    const fetchCourse = async () => {
      try {
        setLoading(true);
        const response = await fetch(`https://fastapi-app-1025252921527.us-central1.run.app/course/${courseId}`);
        if (!response.ok) throw new Error('LMS endpoint is unreachable. Verify Local Server status.');
        const data = await response.json();
        
        setCourse(data);
        const videos = flattenVideos(data.structure);
        if (videos.length > 0) setActiveVideo(videos[0]);
        
        // Auto-expand top level segments
        const initialExpansion = {};
        data.structure.forEach(node => { initialExpansion[node.id] = true; });
        setExpandedNodes(initialExpansion);
      } catch (err) {
        setError(err.message || 'LMS Initialization Error.');
      } finally {
        setLoading(false);
      }
    };

    if (courseId) fetchCourse();
  }, [courseId]);

  const flatVideos = useMemo(() => flattenVideos(course?.structure), [course]);
  
  const currentIndex = useMemo(() => 
    activeVideo ? flatVideos.findIndex(v => v.id === activeVideo.id) : -1,
  [activeVideo, flatVideos]);

  const breadcrumbs = useMemo(() => 
    (course && activeVideo) ? findPath(course.structure, activeVideo.id) : [],
  [course, activeVideo]);

  const handleNext = useCallback(() => {
    if (currentIndex < flatVideos.length - 1) {
      setActiveVideo(flatVideos[currentIndex + 1]);
      if (summaryScrollRef.current) summaryScrollRef.current.scrollTop = 0;
    }
  }, [currentIndex, flatVideos]);

  const handlePrev = useCallback(() => {
    if (currentIndex > 0) {
      setActiveVideo(flatVideos[currentIndex - 1]);
      if (summaryScrollRef.current) summaryScrollRef.current.scrollTop = 0;
    }
  }, [currentIndex, flatVideos]);

  const formatSummary = (text) => {
    if (!text) return <p className="text-slate-400 italic font-medium">No lesson notes found for this topic.</p>;
    
    return text.split('\n').map((line, i) => {
      const trimmed = line.trim();
      if (!trimmed) return <div key={i} className="h-4" />;
      if (trimmed.startsWith('#')) {
        const level = (trimmed.match(/#/g) || []).length;
        const clean = trimmed.replace(/#/g, '').trim();
        return (
          <h3 key={i} className={`font-black text-slate-900 mb-4 tracking-tighter border-b border-slate-100 pb-2 ${level === 1 ? 'text-2xl mt-8' : 'text-lg mt-10'}`}>
            {clean}
          </h3>
        );
      }
      if (trimmed.startsWith('-') || trimmed.startsWith('*')) {
        return (
          <div key={i} className="flex gap-4 mb-4 items-start group">
            <div className="mt-2.5 w-1.5 h-1.5 rounded-full bg-red-600 group-hover:scale-150 transition-transform shrink-0 shadow-[0_0_8px_rgba(220,38,38,0.3)]" />
            <span className="text-slate-600 text-[13px] leading-relaxed font-semibold">{trimmed.substring(1).trim()}</span>
          </div>
        );
      }
      return <p key={i} className="text-slate-600 text-[14px] leading-loose mb-5 font-medium">{trimmed}</p>;
    });
  };

  if (loading) return (
    <div className="flex flex-col items-center justify-center h-screen bg-slate-950">
      <div className="relative">
        <div className="w-32 h-32 border-[6px] border-red-500/10 rounded-full animate-ping absolute inset-0"></div>
        <GraduationCap className="w-32 h-32 text-red-600 animate-pulse relative z-10" />
      </div>
      <p className="mt-12 text-red-400 font-black uppercase tracking-[0.5em] text-[10px] animate-pulse">Initializing LMS Core...</p>
    </div>
  );

  if (error || !course) return (
    <div className="flex items-center justify-center h-screen bg-slate-50 p-6">
      <div className="text-center p-14 bg-white shadow-2xl rounded-[3rem] border border-red-100 max-w-xl">
        <div className="w-24 h-24 bg-red-50 text-red-600 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 shadow-inner">
          <X className="w-12 h-12" />
        </div>
        <h2 className="text-4xl font-black text-slate-900 mb-6 tracking-tighter uppercase leading-none">System Critical</h2>
        <p className="text-slate-500 mb-10 leading-relaxed font-bold">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="w-full py-6 bg-slate-950 text-white rounded-4xl font-black hover:bg-red-700 transition-all shadow-2xl uppercase tracking-[0.2em] text-xs"
        >
          Re-Initialize LMS
        </button>
      </div>
    </div>
  );

  const TreeNode = ({ item, level }) => {
    const isExpanded = expandedNodes[item.id];
    const hasItems = item.items && item.items.length > 0;
    const isActive = activeVideo?.id === item.id;

    const Icon = () => {
      if (item.type === 'folder') return <FolderIcon className="w-4 h-4 text-slate-300" />;
      if (item.type === 'topic') return <BookOpen className="w-4 h-4 text-slate-300" />;
      return <PlayCircle className={`w-4 h-4 ${isActive ? 'text-red-600' : 'text-slate-300'}`} />;
    };

    return (
      <div className="mb-0.5">
        <div 
          onClick={() => {
            if (hasItems) setExpandedNodes(p => ({ ...p, [item.id]: !p[item.id] }));
            if (item.type === 'video') {
              // Fix: Find the video in flatVideos to ensure the root-level 'summary' is loaded
              const processedVideo = flatVideos.find(v => v.id === item.id);
              setActiveVideo(processedVideo || item);
              if (summaryScrollRef.current) summaryScrollRef.current.scrollTop = 0;
            }
          }}
          className={`group flex items-center gap-3 py-3 px-4 rounded-2xl cursor-pointer transition-all duration-300 
            ${isActive ? 'bg-red-50 text-red-900 font-black border-l-4 border-red-600 shadow-sm' : 'hover:bg-slate-50 text-slate-500 font-semibold'}`}
          style={{ paddingLeft: `${level * 1.5 + 1}rem` }}
        >
          {hasItems && (
            <span className="shrink-0 transition-transform duration-300">
              {isExpanded ? <ChevronDown className="w-4 h-4 opacity-40" /> : <ChevronRight className="w-4 h-4 opacity-40" />}
            </span>
          )}
          <Icon />
          <span className="truncate text-[11px] tracking-tight">{item.title}</span>
          {isActive && (
            <div className="ml-auto w-1.5 h-1.5 bg-red-600 rounded-full animate-pulse" />
          )}
        </div>
        {hasItems && isExpanded && (
          <div className="mt-0.5 transition-all">
            {item.items.map(subItem => <TreeNode key={subItem.id} item={subItem} level={level + 1} />)}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-white selection:bg-red-600 selection:text-white">
      {/* Navigation Sidebar */}
      <aside 
        className={`${isSidebarOpen ? 'w-80' : 'w-0'} shrink-0 bg-white border-r border-slate-100 transition-all duration-500 ease-in-out relative flex flex-col z-50 shadow-2xl overflow-hidden`}
      >
        <div className="p-8 border-b border-slate-50 flex items-center justify-between shrink-0 bg-white/95 backdrop-blur">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-950 rounded-2xl flex items-center justify-center shadow-2xl shadow-slate-200">
              <Terminal className="w-6 h-6 text-red-400" />
            </div>
            <div>
              <h1 className="font-black text-slate-950 text-base tracking-tighter uppercase leading-none">{course.title}</h1>
              <span className="text-[9px] font-black text-red-500 uppercase tracking-[0.2em] mt-1.5 block">LMS Hub v3.1</span>
            </div>
          </div>
          <button onClick={() => setIsSidebarOpen(false)} className="p-2 hover:bg-slate-50 text-slate-300 hover:text-slate-950 rounded-xl transition-all">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4 space-y-1 custom-scroll no-scrollbar hover:overflow-y-auto">
          {course.structure.map(item => <TreeNode key={item.id} item={item} level={0} />)}
        </div>

        <div className="p-8 bg-slate-50/50 border-t border-slate-100 shrink-0">
          <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.3em] text-slate-400 font-black mb-4">
            <span>Course Progress</span>
            <span className="text-red-600 font-black">{Math.round((currentIndex + 1) / flatVideos.length * 100)}%</span>
          </div>
          <div className="h-2.5 w-full bg-slate-200 rounded-full overflow-hidden shadow-inner">
            <div 
              className="h-full bg-red-600 transition-all duration-1000 ease-out shadow-[0_0_12px_rgba(220,38,38,0.5)]" 
              style={{ width: `${(currentIndex + 1) / flatVideos.length * 100}%` }}
            ></div>
          </div>
          <div className="mt-4 flex items-center justify-between">
            <p className="text-[9px] text-slate-400 font-bold uppercase flex items-center gap-2">
              <CheckCircle2 className="w-3 h-3 text-emerald-500" />
              {currentIndex + 1} / {flatVideos.length} Lessons
            </p>
            <span className="text-[9px] text-red-500 font-black uppercase tracking-widest bg-red-50 px-2 py-0.5 rounded-full border border-red-100">
              Active
            </span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col h-full overflow-hidden bg-slate-50">
        <header className="h-20 bg-white/95 backdrop-blur border-b border-slate-100 flex items-center px-8 gap-8 sticky top-0 z-40 shrink-0">
          {!isSidebarOpen && (
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-3 bg-slate-950 text-white rounded-[1.25rem] hover:scale-105 active:scale-95 transition-all shadow-xl shadow-slate-200"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}

          <nav className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest overflow-hidden whitespace-nowrap">
            {breadcrumbs?.map((crumb, idx) => (
              <React.Fragment key={crumb.id}>
                {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
                <span className={`px-3 py-1.5 rounded-xl border ${idx === breadcrumbs.length - 1 ? 'bg-red-600 text-white border-red-600 shadow-xl shadow-red-100' : 'text-slate-400 bg-white border-slate-100'}`}>
                  {crumb.title}
                </span>
              </React.Fragment>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-4">
            <div className="hidden lg:flex px-4 py-2 bg-slate-900 rounded-2xl text-[9px] font-black text-red-400 uppercase tracking-widest items-center gap-2 shadow-xl shadow-slate-200 border border-slate-800">
              <Clock className="w-3 h-3" />
              <span>Current Session: Active</span>
            </div>
            <div className="w-10 h-10 bg-red-50 border border-red-100 rounded-full flex items-center justify-center text-red-600 shadow-sm">
              <Activity className="w-5 h-5" />
            </div>
          </div>
        </header>

        {/* LMS Grid Layout */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 xl:grid-cols-[1fr_420px] 2xl:grid-cols-[1fr_480px]">
          
          {/* Video Player Area */}
          <div className="flex-1 overflow-y-auto p-8 lg:p-12 custom-scroll scroll-smooth">
            <div className="max-w-6xl mx-auto space-y-10">
              
              {/* Ultra-HD Player Container */}
              <div className="aspect-video bg-slate-900 rounded-[3rem] overflow-hidden shadow-[0_50px_100px_-20px_rgba(220,38,38,0.1)] ring-1 ring-slate-800 relative group transition-all duration-700 hover:scale-[1.005]">
                {activeVideo ? (
                  <iframe
                    className="w-full h-full"
                    src={`https://www.youtube.com/embed/${activeVideo.videoId}?rel=0&modestbranding=1&autoplay=0&hd=1`}
                    title={activeVideo.title}
                    frameBorder="0"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                  ></iframe>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-700 gap-4">
                    <PlayCircle className="w-20 h-20 opacity-20 text-red-400" />
                    <p className="font-black tracking-widest uppercase text-xs">Waiting for stream initialization...</p>
                  </div>
                )}
              </div>

              {/* Lesson Controls Panel */}
              <div className="bg-white p-10 rounded-[3rem] shadow-xl shadow-slate-200 border border-slate-50 flex flex-col lg:flex-row items-center justify-between gap-10">
                <div className="space-y-4 text-center lg:text-left">
                   <div className="flex items-center justify-center lg:justify-start gap-3">
                    <span className="px-4 py-1.5 bg-red-50 text-red-700 text-[10px] font-black uppercase tracking-[0.2em] rounded-full border border-red-100">Current Lesson</span>
                    <Layout className="w-4 h-4 text-slate-200" />
                  </div>
                  <h2 className="text-3xl md:text-4xl font-black text-slate-950 tracking-tighter leading-none">{activeVideo?.title}</h2>
                  <div className="flex items-center justify-center lg:justify-start gap-2">
                    <Sparkles className="w-4 h-4 text-red-400" />
                    <p className="text-slate-400 text-sm font-bold uppercase tracking-widest">{breadcrumbs?.[breadcrumbs.length - 2]?.title || 'Course Topic'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 w-full lg:w-auto">
                   <button 
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                    className="flex-1 lg:flex-none group flex items-center justify-center gap-3 px-8 py-5 rounded-3xl border-2 border-slate-100 text-slate-500 hover:bg-slate-50 hover:border-slate-200 disabled:opacity-20 disabled:cursor-not-allowed transition-all font-black text-[10px] uppercase tracking-widest"
                  >
                    <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                    Previous
                  </button>
                  <button 
                    onClick={handleNext}
                    disabled={currentIndex === flatVideos.length - 1}
                    className="flex-1 lg:flex-none group flex items-center justify-center gap-3 px-10 py-5 bg-red-600 text-white rounded-3xl hover:bg-red-700 shadow-2xl shadow-red-200 disabled:opacity-20 disabled:cursor-not-allowed transition-all font-black text-[10px] uppercase tracking-widest"
                  >
                    Next Lesson
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              </div>

              {/* Interaction Placeholder */}
              <div className="bg-white p-10 rounded-[3rem] shadow-xl shadow-slate-200 border border-slate-50 opacity-60 grayscale pointer-events-none">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 bg-slate-900 rounded-3xl flex items-center justify-center shadow-2xl">
                    <Sparkles className="w-6 h-6 text-red-400" />
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-xl tracking-tight uppercase">Support Agent</h3>
                    <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest mt-1">Status: Offline / Maintenance</p>
                  </div>
                </div>
                <div className="w-full h-24 bg-slate-50 rounded-4xl border-2 border-dashed border-slate-200" />
              </div>

              <div className="h-24" />
            </div>
          </div>

          {/* Lesson Summary Sidebar */}
          <aside className="bg-white border-l border-slate-100 flex flex-col h-full overflow-hidden shadow-[-20px_0_60px_rgba(0,0,0,0.02)] z-30">
            {/* Sidebar Header (Pinned) */}
            <div className="p-8 border-b border-slate-50 flex items-center justify-between shrink-0 bg-white/95 backdrop-blur">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 bg-red-50 border border-red-100 rounded-xl flex items-center justify-center text-red-600 shadow-sm">
                  <FileText className="w-5 h-5" />
                </div>
                <span className="font-black text-slate-950 tracking-tighter uppercase text-sm">Lesson Summary</span>
              </div>
              <div className="px-4 py-1.5 bg-emerald-50 text-emerald-600 text-[9px] font-black uppercase tracking-[0.2em] rounded-full border border-emerald-100">
                Verified Content
              </div>
            </div>

            {/* Scrollable Summary & Stats Body */}
            <div 
              ref={summaryScrollRef}
              className="flex-1 overflow-y-auto p-10 custom-scroll space-y-12"
            >
              {activeVideo ? (
                <div className="animate-in fade-in slide-in-from-right-8 duration-700 pb-12">
                  <section>
                    <div className="flex items-center gap-3 mb-8">
                      <Cpu className="w-5 h-5 text-red-400" />
                      <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em]">Topics Covered</p>
                    </div>
                    <div className="relative prose-slate prose-invert">
                       {formatSummary(activeVideo.summary)}
                    </div>
                  </section>
                  
                  {/* Stats Matrix */}
                  <section className="pt-12 border-t border-slate-50 space-y-8">
                    <div className="flex items-center gap-3 text-[10px] text-slate-400 font-black uppercase tracking-[0.4em]">
                      <Target className="w-5 h-5 text-red-300" />
                      <span>Curriculum Data</span>
                    </div>
                    
                    <div className="grid grid-cols-1 gap-4">
                       <div className="flex justify-between items-center p-6 bg-slate-50 rounded-3xl border border-slate-100 group hover:bg-white hover:shadow-xl transition-all duration-300">
                        <div className="flex items-center gap-3">
                          <Layout className="w-4 h-4 text-slate-300" />
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Complexity Level</span>
                        </div>
                        <span className="text-xs font-black text-slate-900">Standard</span>
                      </div>
                      <div className="flex justify-between items-center p-6 bg-red-50 rounded-3xl border border-red-100 group hover:shadow-xl transition-all duration-300">
                        <div className="flex items-center gap-3">
                          <BarChart3 className="w-4 h-4 text-red-400" />
                          <span className="text-[10px] font-black text-red-600 uppercase tracking-widest">Sequence Order</span>
                        </div>
                        <span className="text-xs font-black text-red-950">Lesson {currentIndex + 1}</span>
                      </div>
                      <div className="flex justify-between items-center p-6 bg-slate-50 rounded-3xl border border-slate-100 group hover:bg-white hover:shadow-xl transition-all duration-300">
                        <div className="flex items-center gap-3">
                          <CheckCircle2 className="w-4 h-4 text-slate-300" />
                          <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Lessons Left</span>
                        </div>
                        <span className="text-xs font-black text-slate-900">{flatVideos.length - (currentIndex + 1)} Items</span>
                      </div>
                    </div>
                  </section>

                  <div className="py-12 text-center border-t border-slate-50">
                    <p className="text-[9px] font-black text-slate-200 uppercase tracking-[0.5em] flex items-center justify-center gap-3">
                      <Sparkles className="w-4 h-4 text-red-100" />
                      LMS Engine Hub 3.1.5
                    </p>
                  </div>
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center p-12">
                   <div className="w-24 h-24 bg-slate-50 rounded-[2.5rem] flex items-center justify-center mb-8 shadow-inner animate-pulse">
                      <GraduationCap className="w-10 h-10 text-red-200" />
                   </div>
                   <h4 className="font-black text-slate-950 uppercase tracking-[0.3em] text-xs">Waiting for Content...</h4>
                   <p className="text-slate-400 text-[10px] mt-4 font-black leading-relaxed uppercase tracking-[0.3em]">Initialize a lesson from the sidebar</p>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};

export default Course;