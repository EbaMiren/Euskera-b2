import React, { useState, useEffect } from 'react';
import { 
  BookOpen, 
  Users, 
  Sparkles, 
  Plus, 
  Search, 
  ChevronRight, 
  FileText, 
  Settings,
  LayoutDashboard,
  GraduationCap,
  BrainCircuit,
  Loader2,
  Trash2,
  Save,
  Languages,
  Calendar,
  Clock,
  ListChecks,
  BookText,
  MessageSquare,
  Send,
  Bot
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  generateLessonPlan, 
  generateExercises, 
  suggestActivities, 
  generateReading, 
  generateVocabulary,
  startChat
} from './services/geminiService';
import { Student, LessonMaterial, Level, ClassSession } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'materials' | 'students' | 'generator' | 'schedule' | 'chat'>('dashboard');
  const [materials, setMaterials] = useState<LessonMaterial[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [sessions, setSessions] = useState<ClassSession[]>([]);
  const [loading, setLoading] = useState(false);
  const [generatedContent, setGeneratedContent] = useState<string | null>(null);

  // Model selection state
  const [selectedModel, setSelectedModel] = useState<'gemini-3-flash-preview' | 'gemini-3.1-pro-preview'>('gemini-3-flash-preview');
  const [hasApiKey, setHasApiKey] = useState(false);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [userInput, setUserInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [chatInstance, setChatInstance] = useState<any>(null);

  // Generator form state
  const [genLanguage, setGenLanguage] = useState('Ingelesa');
  const [genLevel, setGenLevel] = useState<Level>('B1');
  const [genTopic, setGenTopic] = useState('');
  const [genType, setGenType] = useState<'plan' | 'exercises' | 'activities' | 'reading' | 'vocabulary'>('plan');

  useEffect(() => {
    const savedMaterials = localStorage.getItem('linguopro_materials');
    const savedStudents = localStorage.getItem('linguopro_students');
    const savedSessions = localStorage.getItem('linguopro_sessions');
    if (savedMaterials) setMaterials(JSON.parse(savedMaterials));
    if (savedStudents) setStudents(JSON.parse(savedStudents));
    if (savedSessions) setSessions(JSON.parse(savedSessions));

    // Check for API key
    const checkKey = async () => {
      const aistudio = (window as any).aistudio;
      if (aistudio?.hasSelectedApiKey) {
        const hasKey = await aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    // Initialize chat
    const systemInstruction = "Hizkuntza irakasleentzako laguntzaile aditua zara. Zure helburua irakasleei eskolak prestatzen, zalantzak argitzen eta materialak hobetzen laguntzea da. Erantzun guztiak euskaraz eman behar dituzu, modu atsegin eta profesionalean.";
    setChatInstance(startChat(systemInstruction, selectedModel));
    setChatMessages([]); // Clear chat when model changes
  }, [selectedModel]);

  const handleOpenKeySelector = async () => {
    const aistudio = (window as any).aistudio;
    if (aistudio?.openSelectKey) {
      await aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const handleSendMessage = async () => {
    if (!userInput.trim() || !chatInstance) return;

    const newMessage: ChatMessage = { role: 'user', text: userInput };
    setChatMessages(prev => [...prev, newMessage]);
    setUserInput('');
    setIsTyping(true);

    try {
      const response = await chatInstance.sendMessage({ message: userInput });
      const modelMessage: ChatMessage = { role: 'model', text: response.text || '' };
      setChatMessages(prev => [...prev, modelMessage]);
    } catch (error) {
      console.error("Chat error:", error);
    } finally {
      setIsTyping(false);
    }
  };

  useEffect(() => {
    localStorage.setItem('linguopro_materials', JSON.stringify(materials));
  }, [materials]);

  useEffect(() => {
    localStorage.setItem('linguopro_students', JSON.stringify(students));
  }, [students]);

  useEffect(() => {
    localStorage.setItem('linguopro_sessions', JSON.stringify(sessions));
  }, [sessions]);

  const handleGenerate = async () => {
    if (!genTopic) return;
    setLoading(true);
    try {
      let result = '';
      if (genType === 'plan') {
        result = await generateLessonPlan(genLanguage, genLevel, genTopic, selectedModel);
      } else if (genType === 'exercises') {
        result = await generateExercises(genLanguage, genLevel, genTopic, 'multiple_choice', selectedModel);
      } else if (genType === 'activities') {
        result = await suggestActivities(genLanguage, genLevel, genTopic, selectedModel);
      } else if (genType === 'reading') {
        result = await generateReading(genLanguage, genLevel, genTopic, selectedModel);
      } else if (genType === 'vocabulary') {
        result = await generateVocabulary(genLanguage, genLevel, genTopic, selectedModel);
      }
      setGeneratedContent(result);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const saveMaterial = () => {
    if (!generatedContent) return;
    const newMaterial: LessonMaterial = {
      id: Date.now().toString(),
      title: `${genLanguage} ${genLevel}: ${genTopic}`,
      type: genType,
      content: generatedContent,
      date: new Date().toLocaleDateString('eu-ES')
    };
    setMaterials([newMaterial, ...materials]);
    setGeneratedContent(null);
    setGenTopic('');
    setActiveTab('materials');
  };

  const deleteMaterial = (id: string) => {
    setMaterials(materials.filter(m => m.id !== id));
  };

  const addStudent = () => {
    const name = prompt('Ikaslearen izena:');
    if (!name) return;
    const newStudent: Student = {
      id: Date.now().toString(),
      name,
      level: 'A1',
      notes: '',
      progress: 0
    };
    setStudents([...students, newStudent]);
  };

  const addSession = () => {
    if (students.length === 0) {
      alert('Lehenengo ikasle bat gehitu behar duzu.');
      return;
    }
    const studentId = students[0].id; // Simplified for demo
    const topic = prompt('Saioaren gaia:');
    if (!topic) return;
    const newSession: ClassSession = {
      id: Date.now().toString(),
      studentId,
      date: new Date().toLocaleDateString('eu-ES'),
      time: '10:00',
      topic
    };
    setSessions([newSession, ...sessions]);
  };

  return (
    <div className="flex h-screen bg-zinc-50 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-white border-r border-zinc-200 flex flex-col">
        <div className="p-6 flex items-center gap-3">
          <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
            <GraduationCap size={24} />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-900">LinguoPro</h1>
        </div>

        <nav className="flex-1 px-4 py-4 space-y-1">
          <SidebarItem 
            icon={<LayoutDashboard size={20} />} 
            label="Panel Nagusia" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={<BrainCircuit size={20} />} 
            label="IA Sortzailea" 
            active={activeTab === 'generator'} 
            onClick={() => setActiveTab('generator')} 
          />
          <SidebarItem 
            icon={<BookOpen size={20} />} 
            label="Nire Materialak" 
            active={activeTab === 'materials'} 
            onClick={() => setActiveTab('materials')} 
          />
          <SidebarItem 
            icon={<Users size={20} />} 
            label="Ikasleak" 
            active={activeTab === 'students'} 
            onClick={() => setActiveTab('students')} 
          />
          <SidebarItem 
            icon={<Calendar size={20} />} 
            label="Ordutegia" 
            active={activeTab === 'schedule'} 
            onClick={() => setActiveTab('schedule')} 
          />
          <SidebarItem 
            icon={<MessageSquare size={20} />} 
            label="IA Txata" 
            active={activeTab === 'chat'} 
            onClick={() => setActiveTab('chat')} 
          />
        </nav>

        <div className="p-4 border-t border-zinc-100">
          <div className="flex items-center gap-3 p-2 rounded-lg hover:bg-zinc-50 transition-colors cursor-pointer">
            <div className="w-8 h-8 rounded-full bg-zinc-200 flex items-center justify-center text-zinc-600 font-medium text-sm">
              EP
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-zinc-900 truncate">Eduardo Irakaslea</p>
              <p className="text-xs text-zinc-500 truncate">eba395@gmail.com</p>
            </div>
            <Settings size={16} className="text-zinc-400" />
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-8 sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-zinc-800">
            {activeTab === 'dashboard' && 'Kontrol Panela'}
            {activeTab === 'generator' && 'IA bidezko Material Sortzailea'}
            {activeTab === 'materials' && 'Materialen Liburutegia'}
            {activeTab === 'students' && 'Ikasleen Kudeaketa'}
            {activeTab === 'schedule' && 'Eskola Ordutegia'}
          </h2>
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
              <input 
                type="text" 
                placeholder="Bilatu..." 
                className="pl-10 pr-4 py-2 bg-zinc-100 border-none rounded-full text-sm focus:ring-2 focus:ring-emerald-500 w-64"
              />
            </div>
          </div>
        </header>

        <div className="p-8 max-w-6xl mx-auto">
          <AnimatePresence mode="wait">
            {activeTab === 'dashboard' && (
              <motion.div 
                key="dashboard"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-8"
              >
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                  <StatCard title="Materialak" value={materials.length} icon={<FileText className="text-blue-600" />} />
                  <StatCard title="Ikasleak" value={students.length} icon={<Users className="text-emerald-600" />} />
                  <StatCard title="Saioak" value={sessions.length} icon={<Calendar className="text-purple-600" />} />
                  <StatCard title="Gaurko Eskolak" value="4" icon={<Clock className="text-amber-600" />} />
                </div>

                <div className="bg-emerald-600 rounded-3xl p-8 text-white relative overflow-hidden shadow-xl shadow-emerald-100">
                  <div className="relative z-10">
                    <h3 className="text-2xl font-bold mb-2">Eguneko Aholkua</h3>
                    <p className="text-emerald-50 max-w-2xl">
                      "Gogoratu ikasleei ahozko praktika gehiago ematea. IA erabili dezakezu elkarrizketa-gai interesgarriak sortzeko."
                    </p>
                  </div>
                  <Sparkles className="absolute right-[-20px] bottom-[-20px] w-48 h-48 text-white/10" />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-bold text-zinc-900">Azken Materialak</h3>
                      <button onClick={() => setActiveTab('materials')} className="text-emerald-600 text-sm font-medium hover:underline">Guztiak ikusi</button>
                    </div>
                    <div className="space-y-4">
                      {materials.slice(0, 4).map(m => (
                        <div key={m.id} className="flex items-center gap-4 p-3 rounded-xl hover:bg-zinc-50 transition-colors border border-transparent hover:border-zinc-100">
                          <div className={cn(
                            "w-10 h-10 rounded-lg flex items-center justify-center",
                            m.type === 'plan' ? "bg-blue-50 text-blue-600" : "bg-zinc-100 text-zinc-500"
                          )}>
                            <FileText size={20} />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-zinc-900">{m.title}</p>
                            <p className="text-xs text-zinc-500 capitalize">{m.type} • {m.date}</p>
                          </div>
                          <ChevronRight size={16} className="text-zinc-400" />
                        </div>
                      ))}
                      {materials.length === 0 && (
                        <p className="text-center py-8 text-zinc-400 text-sm">Ez dago materialik oraindik.</p>
                      )}
                    </div>
                  </div>

                  <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="font-bold text-zinc-900">Hurrengo Saioak</h3>
                      <button onClick={addSession} className="p-2 rounded-full bg-emerald-50 text-emerald-600 hover:bg-emerald-100 transition-colors">
                        <Plus size={18} />
                      </button>
                    </div>
                    <div className="space-y-4">
                      {sessions.slice(0, 4).map(s => (
                        <div key={s.id} className="flex items-center gap-4 p-3 border-l-4 border-emerald-500 bg-emerald-50/30 rounded-r-xl">
                          <div className="flex-1">
                            <p className="text-sm font-bold text-zinc-900">{s.topic}</p>
                            <div className="flex items-center gap-3 mt-1">
                              <span className="text-xs text-zinc-500 flex items-center gap-1"><Calendar size={12} /> {s.date}</span>
                              <span className="text-xs text-zinc-500 flex items-center gap-1"><Clock size={12} /> {s.time}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                      {sessions.length === 0 && (
                        <p className="text-center py-8 text-zinc-400 text-sm">Ez dago saiorik programatuta.</p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'generator' && (
              <motion.div 
                key="generator"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-4xl mx-auto"
              >
                <div className="bg-white p-8 rounded-3xl border border-zinc-200 shadow-sm space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-zinc-700">Hizkuntza</label>
                      <select 
                        value={genLanguage}
                        onChange={(e) => setGenLanguage(e.target.value)}
                        className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        <option>Ingelesa</option>
                        <option>Frantsesa</option>
                        <option>Alemana</option>
                        <option>Italiera</option>
                        <option>Portugesa</option>
                        <option>Txinera</option>
                        <option>Euskara</option>
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-semibold text-zinc-700">Maila (MCER)</label>
                      <select 
                        value={genLevel}
                        onChange={(e) => setGenLevel(e.target.value as Level)}
                        className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                      >
                        <option>A1</option>
                        <option>A2</option>
                        <option>B1</option>
                        <option>B2</option>
                        <option>C1</option>
                        <option>C2</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-zinc-700">Ikasgaiaren gaia</label>
                    <input 
                      type="text" 
                      value={genTopic}
                      onChange={(e) => setGenTopic(e.target.value)}
                      placeholder="Adibidez: Orainaldi burutua, Bidaietako hiztegia, Elkarrizketa-praktika..."
                      className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none"
                    />
                  </div>

                  <div className="space-y-4">
                    <label className="text-sm font-semibold text-zinc-700">Zer sortu nahi duzu?</label>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                      <TypeOption 
                        active={genType === 'plan'} 
                        onClick={() => setGenType('plan')} 
                        label="Plana" 
                        icon={<BookOpen size={18} />} 
                      />
                      <TypeOption 
                        active={genType === 'exercises'} 
                        onClick={() => setGenType('exercises')} 
                        label="Ariketak" 
                        icon={<ListChecks size={18} />} 
                      />
                      <TypeOption 
                        active={genType === 'activities'} 
                        onClick={() => setGenType('activities')} 
                        label="Jolasak" 
                        icon={<Sparkles size={18} />} 
                      />
                      <TypeOption 
                        active={genType === 'reading'} 
                        onClick={() => setGenType('reading')} 
                        label="Irakurketa" 
                        icon={<BookText size={18} />} 
                      />
                      <TypeOption 
                        active={genType === 'vocabulary'} 
                        onClick={() => setGenType('vocabulary')} 
                        label="Hiztegia" 
                        icon={<Languages size={18} />} 
                      />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <label className="text-sm font-semibold text-zinc-700">IA Modeloaren Aukeraketa</label>
                    <div className="flex gap-4">
                      <button 
                        onClick={() => setSelectedModel('gemini-3-flash-preview')}
                        className={cn(
                          "flex-1 p-4 rounded-2xl border-2 transition-all text-left",
                          selectedModel === 'gemini-3-flash-preview' 
                            ? "border-emerald-600 bg-emerald-50 text-emerald-900" 
                            : "border-zinc-100 bg-zinc-50 text-zinc-500 hover:border-zinc-200"
                        )}
                      >
                        <div className="font-bold">Gemini 3 Flash</div>
                        <div className="text-xs opacity-70">Azkarra eta eraginkorra</div>
                      </button>
                      <button 
                        onClick={() => setSelectedModel('gemini-3.1-pro-preview')}
                        className={cn(
                          "flex-1 p-4 rounded-2xl border-2 transition-all text-left",
                          selectedModel === 'gemini-3.1-pro-preview' 
                            ? "border-emerald-600 bg-emerald-50 text-emerald-900" 
                            : "border-zinc-100 bg-zinc-50 text-zinc-500 hover:border-zinc-200"
                        )}
                      >
                        <div className="font-bold">Gemini 3.1 Pro</div>
                        <div className="text-xs opacity-70">Adimentsuagoa eta sakonagoa</div>
                      </button>
                    </div>
                    
                    {selectedModel === 'gemini-3.1-pro-preview' && !hasApiKey && (
                      <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-4">
                        <div className="text-sm text-amber-800">
                          <p className="font-bold">API Gakoa Beharrezkoa</p>
                          <p className="text-xs">Gemini 3.1 Pro erabiltzeko zure API gakoa hautatu behar duzu.</p>
                        </div>
                        <button 
                          onClick={handleOpenKeySelector}
                          className="px-4 py-2 bg-amber-600 text-white rounded-xl text-sm font-bold hover:bg-amber-700 transition-colors whitespace-nowrap"
                        >
                          Gakoa Hautatu
                        </button>
                      </div>
                    )}
                  </div>

                  <button 
                    onClick={handleGenerate}
                    disabled={loading || !genTopic || (selectedModel === 'gemini-3.1-pro-preview' && !hasApiKey)}
                    className="w-full py-4 bg-emerald-600 text-white rounded-2xl font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-emerald-200"
                  >
                    {loading ? <Loader2 className="animate-spin" /> : <Sparkles size={20} />}
                    {loading ? 'Sortzen...' : 'Materiala Sortu IArekin'}
                  </button>
                </div>

                {generatedContent && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-8 bg-white p-8 rounded-3xl border border-zinc-200 shadow-xl relative"
                  >
                    <div className="flex justify-between items-center mb-6 sticky top-20 bg-white/80 backdrop-blur-sm py-2 z-10">
                      <h3 className="text-xl font-bold text-zinc-900">Sortutako Edukia</h3>
                      <div className="flex gap-2">
                        <button 
                          onClick={() => setGeneratedContent(null)}
                          className="px-4 py-2 text-zinc-500 hover:bg-zinc-100 rounded-lg transition-colors"
                        >
                          Baztertu
                        </button>
                        <button 
                          onClick={saveMaterial}
                          className="px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 transition-colors flex items-center gap-2"
                        >
                          <Save size={18} />
                          Gorde Liburutegian
                        </button>
                      </div>
                    </div>
                    <div className="markdown-body prose prose-zinc max-w-none">
                      <Markdown>{generatedContent}</Markdown>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}

            {activeTab === 'materials' && (
              <motion.div 
                key="materials"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <p className="text-zinc-500 text-sm">{materials.length} material gordeta</p>
                  <button 
                    onClick={() => setActiveTab('generator')}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
                  >
                    <Plus size={18} />
                    Material Berria
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {materials.map(m => (
                    <div key={m.id} className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm hover:shadow-md transition-all group">
                      <div className="flex justify-between items-start mb-4">
                        <div className={cn(
                          "w-10 h-10 rounded-xl flex items-center justify-center",
                          m.type === 'plan' ? "bg-blue-50 text-blue-600" : 
                          m.type === 'exercises' ? "bg-purple-50 text-purple-600" : 
                          m.type === 'reading' ? "bg-emerald-50 text-emerald-600" :
                          "bg-amber-50 text-amber-600"
                        )}>
                          {m.type === 'plan' ? <BookOpen size={20} /> : 
                           m.type === 'exercises' ? <ListChecks size={20} /> : 
                           m.type === 'reading' ? <BookText size={20} /> :
                           <Sparkles size={20} />}
                        </div>
                        <button 
                          onClick={() => deleteMaterial(m.id)}
                          className="p-2 text-zinc-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                      <h4 className="font-bold text-zinc-900 mb-1">{m.title}</h4>
                      <p className="text-xs text-zinc-500 mb-4 uppercase tracking-wider font-semibold">{m.type} • {m.date}</p>
                      <button 
                        onClick={() => {
                          setGeneratedContent(m.content);
                          setGenTopic(m.title);
                          setActiveTab('generator');
                        }}
                        className="w-full py-2 bg-zinc-50 text-zinc-600 rounded-lg text-sm font-medium hover:bg-zinc-100 transition-colors"
                      >
                        Ikusi Edukia
                      </button>
                    </div>
                  ))}
                  {materials.length === 0 && (
                    <div className="col-span-full py-20 text-center space-y-4">
                      <div className="w-16 h-16 bg-zinc-100 rounded-full flex items-center justify-center mx-auto text-zinc-400">
                        <FileText size={32} />
                      </div>
                      <p className="text-zinc-500">Ez duzu materialik gorde oraindik.</p>
                      <button onClick={() => setActiveTab('generator')} className="text-emerald-600 font-bold">Hasi sortzen orain</button>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'students' && (
              <motion.div 
                key="students"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <p className="text-zinc-500 text-sm">{students.length} ikasle erregistratuta</p>
                  <button 
                    onClick={addStudent}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
                  >
                    <Plus size={18} />
                    Ikaslea Gehitu
                  </button>
                </div>

                <div className="bg-white rounded-2xl border border-zinc-200 shadow-sm overflow-hidden">
                  <table className="w-full text-left">
                    <thead className="bg-zinc-50 border-b border-zinc-200">
                      <tr>
                        <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Ikaslea</th>
                        <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Maila</th>
                        <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Aurrerapena</th>
                        <th className="px-6 py-4 text-xs font-bold text-zinc-500 uppercase tracking-wider">Ekintzak</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {students.map(s => (
                        <tr key={s.id} className="hover:bg-zinc-50 transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-xs">
                                {s.name.charAt(0)}
                              </div>
                              <span className="font-medium text-zinc-900">{s.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <span className="px-2 py-1 bg-zinc-100 text-zinc-600 rounded-md text-xs font-bold">{s.level}</span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="w-full bg-zinc-100 rounded-full h-2 max-w-[100px]">
                              <div className="bg-emerald-500 h-2 rounded-full" style={{ width: `${s.progress}%` }}></div>
                            </div>
                          </td>
                          <td className="px-6 py-4">
                            <button className="text-zinc-400 hover:text-emerald-600 transition-colors">
                              <Settings size={18} />
                            </button>
                          </td>
                        </tr>
                      ))}
                      {students.length === 0 && (
                        <tr>
                          <td colSpan={4} className="px-6 py-12 text-center text-zinc-500">Ez dago ikaslerik erregistratuta.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}

            {activeTab === 'schedule' && (
              <motion.div 
                key="schedule"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="space-y-6"
              >
                <div className="flex justify-between items-center">
                  <p className="text-zinc-500 text-sm">Zure eskola saioak</p>
                  <button 
                    onClick={addSession}
                    className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors"
                  >
                    <Plus size={18} />
                    Saioa Gehitu
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sessions.map(s => (
                    <div key={s.id} className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm flex items-center gap-6">
                      <div className="w-16 h-16 bg-emerald-50 rounded-2xl flex flex-col items-center justify-center text-emerald-600">
                        <span className="text-xs font-bold uppercase">{s.date.split('/')[0]}</span>
                        <span className="text-xl font-bold">{s.date.split('/')[1]}</span>
                      </div>
                      <div className="flex-1">
                        <h4 className="font-bold text-zinc-900">{s.topic}</h4>
                        <div className="flex items-center gap-4 mt-2">
                          <span className="text-sm text-zinc-500 flex items-center gap-1"><Clock size={14} /> {s.time}</span>
                          <span className="text-sm text-zinc-500 flex items-center gap-1"><Users size={14} /> {students.find(st => st.id === s.studentId)?.name || 'Ikaslea'}</span>
                        </div>
                      </div>
                      <button className="p-2 text-zinc-300 hover:text-red-500 transition-colors">
                        <Trash2 size={18} />
                      </button>
                    </div>
                  ))}
                  {sessions.length === 0 && (
                    <div className="col-span-full py-20 text-center text-zinc-500">Ez dago saiorik programatuta.</div>
                  )}
                </div>
              </motion.div>
            )}

            {activeTab === 'chat' && (
              <motion.div 
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="flex flex-col h-[calc(100vh-160px)] max-w-4xl mx-auto bg-white rounded-3xl border border-zinc-200 shadow-sm overflow-hidden"
              >
                <div className="p-6 border-b border-zinc-100 bg-zinc-50/50 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                      <Bot size={24} />
                    </div>
                    <div>
                      <h3 className="font-bold text-zinc-900">Irakasle Laguntzailea</h3>
                      <p className="text-xs text-zinc-500">Online • IA bidezko laguntza</p>
                    </div>
                  </div>
                  <div className="flex bg-zinc-200 p-1 rounded-xl">
                    <button 
                      onClick={() => setSelectedModel('gemini-3-flash-preview')}
                      className={cn(
                        "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                        selectedModel === 'gemini-3-flash-preview' ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                      )}
                    >
                      Flash
                    </button>
                    <button 
                      onClick={() => setSelectedModel('gemini-3.1-pro-preview')}
                      className={cn(
                        "px-3 py-1.5 text-xs font-bold rounded-lg transition-all",
                        selectedModel === 'gemini-3.1-pro-preview' ? "bg-white text-emerald-600 shadow-sm" : "text-zinc-500 hover:text-zinc-700"
                      )}
                    >
                      Pro
                    </button>
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {selectedModel === 'gemini-3.1-pro-preview' && !hasApiKey && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex items-center justify-between gap-4 mb-4">
                      <div className="text-sm text-amber-800">
                        <p className="font-bold">API Gakoa Beharrezkoa</p>
                        <p className="text-xs">Gemini 3.1 Pro erabiltzeko zure API gakoa hautatu behar duzu.</p>
                      </div>
                      <button 
                        onClick={handleOpenKeySelector}
                        className="px-4 py-2 bg-amber-600 text-white rounded-xl text-sm font-bold hover:bg-amber-700 transition-colors whitespace-nowrap"
                      >
                        Gakoa Hautatu
                      </button>
                    </div>
                  )}
                  {chatMessages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
                      <MessageSquare size={48} className="text-zinc-300" />
                      <p className="text-zinc-500 max-w-xs">Kaixo! Hizkuntza irakasleentzako laguntzailea naiz. Zertan lagun zaitzaket gaur?</p>
                    </div>
                  )}
                  {chatMessages.map((msg, idx) => (
                    <div key={idx} className={cn(
                      "flex flex-col max-w-[80%]",
                      msg.role === 'user' ? "ml-auto items-end" : "items-start"
                    )}>
                      <div className={cn(
                        "p-4 rounded-2xl text-sm",
                        msg.role === 'user' 
                          ? "bg-emerald-600 text-white rounded-tr-none" 
                          : "bg-zinc-100 text-zinc-800 rounded-tl-none"
                      )}>
                        <Markdown>{msg.text}</Markdown>
                      </div>
                      <span className="text-[10px] text-zinc-400 mt-1 px-1">
                        {msg.role === 'user' ? 'Zuk' : 'IA Laguntzailea'}
                      </span>
                    </div>
                  ))}
                  {isTyping && (
                    <div className="flex items-start gap-2">
                      <div className="bg-zinc-100 p-3 rounded-2xl rounded-tl-none">
                        <Loader2 size={16} className="animate-spin text-zinc-400" />
                      </div>
                    </div>
                  )}
                </div>

                <div className="p-4 border-t border-zinc-100 bg-zinc-50/30">
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleSendMessage(); }}
                    className="flex gap-2"
                  >
                    <input 
                      type="text" 
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      placeholder="Idatzi mezu bat..."
                      className="flex-1 p-3 bg-white border border-zinc-200 rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none text-sm"
                    />
                    <button 
                      type="submit"
                      disabled={!userInput.trim() || isTyping || (selectedModel === 'gemini-3.1-pro-preview' && !hasApiKey)}
                      className="p-3 bg-emerald-600 text-white rounded-xl hover:bg-emerald-700 transition-colors disabled:opacity-50"
                    >
                      <Send size={20} />
                    </button>
                  </form>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function SidebarItem({ icon, label, active, onClick }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all",
        active 
          ? "bg-emerald-50 text-emerald-700 shadow-sm" 
          : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
      )}
    >
      {icon}
      {label}
    </button>
  );
}

function StatCard({ title, value, icon }: { title: string, value: string | number, icon: React.ReactNode }) {
  return (
    <div className="bg-white p-6 rounded-2xl border border-zinc-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="w-10 h-10 rounded-xl bg-zinc-50 flex items-center justify-center">
          {icon}
        </div>
      </div>
      <p className="text-zinc-500 text-sm font-medium mb-1">{title}</p>
      <p className="text-3xl font-bold text-zinc-900">{value}</p>
    </div>
  );
}

function TypeOption({ active, onClick, label, icon }: { active: boolean, onClick: () => void, label: string, icon: React.ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center justify-center gap-2 p-3 rounded-2xl border-2 transition-all",
        active 
          ? "border-emerald-600 bg-emerald-50 text-emerald-700" 
          : "border-zinc-100 bg-zinc-50 text-zinc-500 hover:border-zinc-200"
      )}
    >
      {icon}
      <span className="text-[10px] font-bold uppercase tracking-wider text-center leading-tight">{label}</span>
    </button>
  );
}
