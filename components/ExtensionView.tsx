
import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Loader2, Sprout, Camera, Activity, Play, Square, CheckCircle2, AlertTriangle, RefreshCw, Dog, Stethoscope, Info, ChevronRight, BrainCircuit, HeartPulse, Microscope, ChevronDown, ChevronUp, FileText, CloudSun, Thermometer, Droplets, Wind, ExternalLink } from 'lucide-react';
import { geminiService, WeatherForecastInsight } from '../services/geminiService';
import { ChatMessage, WeatherData, Language } from '../types';
import { TRANSLATIONS } from '../constants';

interface Props {
  language: Language;
  initialTab?: 'diagnose' | 'chat' | 'weather';
}

interface DiagnosticResult {
  plantName?: string;
  breed?: string;
  growthStage?: string;
  reasoningPath?: string;
  diagnosis: string;
  confidence: number;
  isEmergency?: boolean;
  actionPlan: string[];
}

function encode(bytes: Uint8Array) {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

export const ExtensionView: React.FC<Props> = ({ language, initialTab = 'diagnose' }) => {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<'diagnose' | 'chat' | 'weather'>(initialTab);
  const [diagnosticMode, setDiagnosticMode] = useState<'plant' | 'animal'>('plant');
  const [showReliabilityInfo, setShowReliabilityInfo] = useState(false);
  
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'model',
      text: language === 'ar' ? 'مرحباً! أنا مستشارك الفني. كيف يمكنني تزويدك بالدعم الزراعي أو البيطري اليوم؟' : 'Welcome. I am your Technical Advisor. How can I provide agricultural or veterinary support today?',
      timestamp: new Date()
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [forecast, setForecast] = useState<{insights: WeatherForecastInsight[], summary: string, sources: string[]} | null>(null);
  const [isLiveActive, setIsLiveActive] = useState(false);
  const liveSessionRef = useRef<any>(null);
  
  const audioContextRef = useRef<AudioContext | null>(null);
  const nextStartTimeRef = useRef<number>(0);

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<DiagnosticResult | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    const fetchWeather = async () => {
      const data = await geminiService.getAlUlaWeather();
      setWeather(data);
    };
    fetchWeather();
  }, []);

  const handleFetchForecast = async () => {
    setIsLoading(true);
    const data = await geminiService.getAgriculturalForecast(language);
    setForecast(data);
    setIsLoading(false);
  };

  useEffect(() => {
    if (activeTab === 'weather' && !forecast) {
      handleFetchForecast();
    }
  }, [activeTab]);

  const startLive = async () => {
    try {
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
      }
      const sessionPromise = geminiService.connectLive({
        onopen: () => setIsLiveActive(true),
        onmessage: async (message: any) => {
          const base64Audio = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
          if (base64Audio && audioContextRef.current) {
            const ctx = audioContextRef.current;
            nextStartTimeRef.current = Math.max(nextStartTimeRef.current, ctx.currentTime);
            const buffer = await decodeAudioData(decode(base64Audio), ctx, 24000, 1);
            const source = ctx.createBufferSource();
            source.buffer = buffer;
            source.connect(ctx.destination);
            source.start(nextStartTimeRef.current);
            nextStartTimeRef.current += buffer.duration;
          }
        },
        onclose: () => {
          setIsLiveActive(false);
          nextStartTimeRef.current = 0;
        },
      }, language);
      liveSessionRef.current = await sessionPromise;
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const inputCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processor.onaudioprocess = (e) => {
        const data = e.inputBuffer.getChannelData(0);
        const int16 = new Int16Array(data.length);
        for (let i = 0; i < data.length; i++) int16[i] = data[i] * 32768;
        const blob = { data: encode(new Uint8Array(int16.buffer)), mimeType: 'audio/pcm;rate=16000' };
        sessionPromise.then((session: any) => session.sendRealtimeInput({ media: blob }));
      };
      source.connect(processor);
      processor.connect(inputCtx.destination);
    } catch (err) { setIsLiveActive(false); }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim()) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: inputText, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInputText('');
    setIsLoading(true);
    const history = messages.slice(-5).map(m => `${m.role}: ${m.text}`).join('\n');
    const responseText = await geminiService.getAgriculturalAdvice(userMsg.text, history, language, weather || undefined);
    setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: responseText, timestamp: new Date() }]);
    setIsLoading(false);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const b64 = reader.result as string;
        setSelectedImage(b64);
        if (diagnosticMode === 'plant') analyzeCrop(b64.split(',')[1]);
        else analyzeAnimal(b64.split(',')[1]);
      };
      reader.readAsDataURL(file);
    }
  };

  const analyzeCrop = async (data: string) => {
    setIsLoading(true);
    setDiagnosis(null);
    setShowReliabilityInfo(false);
    const res = await geminiService.analyzeCropImage(data, weather || undefined, new Date().toLocaleString('en-US', { month: 'long' }));
    setDiagnosis(res);
    setIsLoading(false);
  };

  const analyzeAnimal = async (data: string) => {
    setIsLoading(true);
    setDiagnosis(null);
    setShowReliabilityInfo(false);
    const res = await geminiService.analyzeAnimalHealth(data, weather || undefined);
    setDiagnosis(res);
    setIsLoading(false);
  };

  return (
    <div className={`flex flex-col h-full bg-stone-50 w-full overflow-hidden ${language === 'ar' ? 'rtl' : 'ltr'}`}>
      
      <div className="bg-white border-b border-stone-200 px-6 py-4 md:px-10 md:py-6 flex flex-col lg:flex-row justify-between items-center gap-6 shrink-0 shadow-sm z-30">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-green-950 rounded-2xl flex items-center justify-center shadow-lg">
            <Microscope className="text-white w-7 h-7" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl md:text-2xl font-black text-stone-900 tracking-tighter leading-none">{t.extension}</h1>
            <p className="text-[10px] font-black text-stone-400 uppercase tracking-[0.2em] mt-1.5 flex items-center gap-2 truncate">
              <Activity size={12} className="text-green-600 animate-pulse shrink-0" /> Intelligent Triage Engine
            </p>
          </div>
        </div>

        <div className="flex bg-stone-100 p-1.5 rounded-[1.2rem] shadow-inner w-full lg:w-auto">
          <button onClick={() => setActiveTab('diagnose')} className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'diagnose' ? 'bg-white text-stone-900 shadow-md scale-[1.05]' : 'text-stone-500 hover:text-stone-700'}`}>
            <Camera size={18} /> {t.cropHealth}
          </button>
          <button onClick={() => setActiveTab('weather')} className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'weather' ? 'bg-white text-stone-900 shadow-md scale-[1.05]' : 'text-stone-500 hover:text-stone-700'}`}>
            <CloudSun size={18} /> {t.coopEvents}
          </button>
          <button onClick={() => setActiveTab('chat')} className={`flex-1 lg:flex-none flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'chat' ? 'bg-white text-stone-900 shadow-md scale-[1.05]' : 'text-stone-500 hover:text-stone-700'}`}>
            <FileText size={18} /> {t.askMurshid}
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden relative flex flex-col w-full">
        {activeTab === 'diagnose' ? (
          <div className="flex-1 flex flex-col h-full w-full">
            {!selectedImage ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 bg-stone-50 overflow-y-auto">
                <div className="max-w-4xl w-full flex flex-col gap-10 animate-fade-in py-10">
                  <div className="text-center space-y-3">
                    <h2 className="text-4xl md:text-5xl font-black text-stone-900 tracking-tight leading-none">{t.cropHealth}</h2>
                    <p className="text-stone-500 text-lg font-medium max-w-lg mx-auto">Neural-path epidemiological and pathological screening for crops and livestock</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <button onClick={() => setDiagnosticMode('plant')} className={`group relative p-8 rounded-[2.5rem] border-2 transition-all flex flex-col items-center text-center gap-6 bg-white overflow-hidden ${diagnosticMode === 'plant' ? 'border-[#2D6A4F] shadow-xl scale-[1.02]' : 'border-stone-200 hover:border-green-300'}`}>
                      <div className={`p-8 rounded-[1.5rem] transition-all shadow-md ${diagnosticMode === 'plant' ? 'bg-[#2D6A4F] text-white' : 'bg-stone-50 text-stone-300'}`}>
                        <Sprout size={48} />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-stone-900 mb-1">Crop/Plant Doctor</h3>
                        <p className="text-stone-500 text-sm font-medium">Biotic/Abiotic Pathological Differentiation</p>
                      </div>
                      {diagnosticMode === 'plant' && <div className="absolute top-6 right-6 bg-[#2D6A4F] text-white p-2 rounded-full"><CheckCircle2 size={16} /></div>}
                    </button>

                    <button onClick={() => setDiagnosticMode('animal')} className={`group relative p-8 rounded-[2.5rem] border-2 transition-all flex flex-col items-center text-center gap-6 bg-white overflow-hidden ${diagnosticMode === 'animal' ? 'border-[#D4A373] shadow-xl scale-[1.02]' : 'border-stone-200 hover:border-amber-300'}`}>
                      <div className={`p-8 rounded-[1.5rem] transition-all shadow-md ${diagnosticMode === 'animal' ? 'bg-[#D4A373] text-white' : 'bg-stone-50 text-stone-300'}`}>
                        <Dog size={48} />
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-stone-900 mb-1">Livestock Doctor</h3>
                        <p className="text-stone-500 text-sm font-medium">Clinical Veterinary Triage & Screening</p>
                      </div>
                      {diagnosticMode === 'animal' && <div className="absolute top-6 right-6 bg-[#D4A373] text-white p-2 rounded-full"><CheckCircle2 size={16} /></div>}
                    </button>
                  </div>

                  <div onClick={() => fileInputRef.current?.click()} className="p-12 lg:p-20 rounded-[3rem] bg-stone-900 text-white flex flex-col items-center gap-8 cursor-pointer hover:bg-black transition-all shadow-2xl group relative overflow-hidden border-4 border-[#D4A373] mx-4">
                    <div className="absolute inset-0 bg-gradient-to-br from-[#D4A373]/10 via-transparent to-white/5 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <div className="w-24 h-24 bg-white/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform"><Camera size={56} className="text-[#D4A373]" /></div>
                    <div className="text-center z-10">
                      <h2 className="text-3xl md:text-5xl font-black mb-1 tracking-tighter uppercase">Initiate Scientific Scan</h2>
                      <p className="text-stone-400 font-black uppercase tracking-[0.4em] text-xs">Calibrated Logic Pipeline</p>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col xl:flex-row h-full overflow-hidden w-full bg-stone-100">
                <div className="flex-1 bg-stone-950 flex flex-col items-center justify-center relative p-8 lg:p-12 overflow-hidden min-w-0">
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(212,163,115,0.08),transparent)]"></div>
                  <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
                    <img src={selectedImage} className="max-w-full max-h-full object-contain rounded-2xl shadow-2xl relative z-10 border border-white/10" alt="Specimen" />
                  </div>
                  
                  {isLoading && (
                    <div className="absolute inset-0 bg-black/80 backdrop-blur-xl flex flex-col items-center justify-center text-white p-12 text-center z-20 animate-fade-in">
                      <Loader2 className="w-16 h-16 animate-spin text-[#D4A373] mb-6" />
                      <h3 className="text-2xl font-black mb-2 tracking-tighter uppercase italic">Executing Scientific Synthesis</h3>
                      <p className="text-stone-400 font-medium">Analyzing morphological markers</p>
                    </div>
                  )}
                  
                  <button onClick={() => { setSelectedImage(null); setDiagnosis(null); }} className="absolute bottom-8 right-8 p-5 bg-white/10 hover:bg-red-500 text-white rounded-[1.5rem] transition-all backdrop-blur-md border border-white/10 z-30 shadow-2xl">
                    <RefreshCw size={24} />
                  </button>
                </div>

                <div className="xl:basis-1/3 xl:min-w-[420px] xl:max-w-[500px] bg-white border-l border-stone-200 overflow-y-auto custom-scrollbar flex flex-col z-20 w-full shrink-0">
                  {diagnosis ? (
                    <div className="p-8 md:p-10 space-y-10 animate-slide-up pb-24">
                      <div className="flex justify-between items-start gap-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-3">
                            <span className="px-2.5 py-1 bg-stone-900 text-white text-[9px] font-black uppercase tracking-[0.2em] rounded-md">Pathological Audit</span>
                            <div className="h-px flex-1 bg-stone-100"></div>
                          </div>
                          <h2 className="text-3xl font-black text-stone-900 tracking-tighter mb-4 leading-none truncate uppercase italic">{diagnosis.plantName || diagnosis.breed}</h2>
                          <div className="flex flex-wrap gap-2">
                             <span className="text-[10px] font-black text-stone-500 uppercase tracking-widest flex items-center gap-1.5 bg-stone-50 border border-stone-100 px-3 py-1.5 rounded-lg">
                               <Sprout size={12} className="text-[#2D6A4F]"/> {diagnosis.growthStage || "Analysis Finalized"}
                             </span>
                          </div>
                        </div>
                        <div className="shrink-0 flex flex-col items-center">
                           <div className="w-16 h-16 rounded-2xl bg-stone-50 border border-stone-100 flex items-center justify-center relative shadow-sm">
                              <svg className="w-full h-full -rotate-90">
                                <circle cx="50%" cy="50%" r="35%" fill="transparent" stroke="#f1f5f9" strokeWidth="5" />
                                <circle cx="50%" cy="50%" r="35%" fill="transparent" stroke={diagnosis.confidence > 80 ? "#D4A373" : "#ea580c"} strokeWidth="5" strokeDasharray="100" strokeDashoffset={`${100 - diagnosis.confidence}`} strokeLinecap="round" />
                              </svg>
                              <span className="absolute inset-0 flex items-center justify-center text-sm font-black text-stone-900">{diagnosis.confidence}%</span>
                           </div>
                        </div>
                      </div>

                      <div className="bg-stone-50 p-8 rounded-[2rem] border border-stone-100 relative">
                        <h4 className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-4 flex items-center gap-2">
                          <Microscope size={14} className="text-[#D4A373]"/> Diagnostic Inference
                        </h4>
                        <p className={`text-xl font-bold text-stone-800 leading-snug mb-5 ${language === 'ar' ? 'text-right' : ''}`}>{diagnosis.diagnosis}</p>
                        <div className="h-px bg-stone-200 w-12 mb-5"></div>
                        <h4 className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-2 italic">Scientific Logic Path</h4>
                        <p className={`text-stone-500 text-base leading-relaxed italic border-l-4 border-[#D4A373] pl-6 ${language === 'ar' ? 'text-right border-l-0 border-r-4 pr-6' : ''}`}>{diagnosis.reasoningPath}</p>
                      </div>

                      <div className="space-y-6">
                         <div className="flex items-center gap-4">
                           <h5 className="text-[10px] font-black text-stone-900 uppercase tracking-widest">Protocol Steps</h5>
                           <div className="h-px flex-1 bg-stone-100"></div>
                         </div>
                         <div className="space-y-4">
                            {diagnosis.actionPlan.map((step, i) => (
                              <div key={i} className="flex gap-6 p-7 rounded-[2.2rem] bg-stone-50 border border-stone-100 items-start hover:bg-white hover:shadow-xl transition-all duration-300 group">
                                <div className="w-10 h-10 rounded-2xl bg-stone-900 text-white flex items-center justify-center shrink-0 text-sm font-black group-hover:bg-[#D4A373] transition-all">{i+1}</div>
                                <p className="text-stone-700 text-base font-bold leading-relaxed">{step}</p>
                              </div>
                            ))}
                         </div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center p-16 text-center space-y-6 opacity-20">
                       <Activity className="w-16 h-16 animate-pulse text-[#D4A373]" />
                       <p className="text-stone-400 font-black text-xl uppercase tracking-[0.4em]">Engine Calibrating</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : activeTab === 'weather' ? (
          <div className="flex-1 flex flex-col max-w-6xl mx-auto w-full p-4 md:p-8 overflow-y-auto">
            <div className="space-y-10 animate-fade-in pb-20">
              <div className="bg-stone-900 text-white p-12 rounded-[3.5rem] shadow-2xl relative overflow-hidden border-b-8 border-[#D4A373]">
                <div className="absolute top-0 right-0 p-12 opacity-10"><CloudSun size={200} /></div>
                <div className="relative z-10">
                   <span className="bg-[#D4A373] text-stone-900 text-[10px] font-black uppercase tracking-[0.4em] px-4 py-2 rounded-full mb-8 inline-block italic">Google Intelligence Active</span>
                   <h2 className="text-5xl font-black mb-4 tracking-tighter uppercase italic">{t.coopEvents}</h2>
                   <p className="text-stone-400 text-xl font-medium max-w-2xl leading-relaxed">{forecast?.summary || "Synchronizing agricultural micro-climate data for AlUla"}</p>
                </div>
              </div>

              {isLoading ? (
                <div className="flex flex-col items-center justify-center p-20 gap-6">
                  <Loader2 className="w-12 h-12 animate-spin text-[#D4A373]" />
                  <p className="text-stone-400 font-black uppercase tracking-widest text-xs">Synthesizing meteorological logic</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {forecast?.insights.map((insight, idx) => (
                    <div key={idx} className="bg-white border border-stone-200 rounded-[2.5rem] p-8 shadow-sm hover:shadow-xl transition-all flex flex-col group">
                      <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-3">
                           <div className="w-12 h-12 bg-stone-50 rounded-2xl flex items-center justify-center border border-stone-100"><Thermometer size={24} className="text-[#D4A373]" /></div>
                           <div>
                             <h4 className="font-black text-stone-900 text-lg uppercase italic tracking-tighter">{insight.period}</h4>
                             <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">{insight.condition}</p>
                           </div>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${insight.riskLevel === 'High' ? 'bg-red-100 text-red-700' : insight.riskLevel === 'Medium' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'}`}>
                          {insight.riskLevel} Risk
                        </span>
                      </div>
                      <div className="mb-6 p-4 bg-stone-50 rounded-2xl border border-stone-100">
                         <div className="flex items-center gap-2 mb-1">
                           <Activity size={12} className="text-[#D4A373]" />
                           <span className="text-[9px] font-black text-stone-400 uppercase tracking-widest">Agri-Impact</span>
                         </div>
                         <p className="text-sm font-bold text-stone-700 leading-snug">{insight.agriImpact}</p>
                      </div>
                      <div className="space-y-3 flex-1">
                         <span className="text-[9px] font-black text-stone-900 uppercase tracking-widest flex items-center gap-2">Protocol <ChevronRight size={10} className="text-[#D4A373]"/></span>
                         {insight.advice.map((a, i) => (
                           <div key={i} className="flex gap-3 items-start">
                             <div className="w-1.5 h-1.5 rounded-full bg-[#D4A373] mt-1.5 shrink-0"></div>
                             <p className="text-xs font-bold text-stone-500 leading-relaxed">{a}</p>
                           </div>
                         ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {forecast?.sources && forecast.sources.length > 0 && (
                <div className="mt-10 pt-10 border-t border-stone-200">
                  <h5 className="text-[10px] font-black text-stone-400 uppercase tracking-[0.3em] mb-4">Grounding Sources</h5>
                  <div className="flex flex-wrap gap-3">
                    {forecast.sources.map((url, i) => (
                      <a key={i} href={url} target="_blank" rel="noreferrer" className="flex items-center gap-2 px-4 py-2 bg-stone-100 hover:bg-stone-200 rounded-xl text-[10px] font-bold text-stone-600 transition-colors">
                        <ExternalLink size={12} /> {new URL(url).hostname}
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col max-w-4xl mx-auto w-full p-4 md:p-8 min-h-0">
            <div className="flex-1 bg-white rounded-[2.5rem] shadow-xl border border-stone-200 flex flex-col overflow-hidden relative">
               <div className="px-10 py-6 border-b border-stone-100 bg-stone-50 flex flex-col sm:flex-row justify-between items-center gap-6 shrink-0">
                  <div className="flex items-center gap-4">
                    <div className="p-3.5 bg-[#FAF3E0] rounded-2xl"><Sprout size={28} className="text-[#D4A373]" /></div>
                    <div>
                      <h2 className="font-black text-stone-900 text-2xl tracking-tighter leading-none">{t.askMurshid}</h2>
                      <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mt-1.5 flex items-center gap-2">
                        <Activity size={10} className="text-green-600 animate-pulse" /> Precision Agronomy Support
                      </p>
                    </div>
                  </div>
                  <button onClick={isLiveActive ? () => { liveSessionRef.current?.close(); setIsLiveActive(false); } : startLive} className={`flex items-center gap-4 px-8 py-3 rounded-full text-[11px] font-black uppercase tracking-widest transition-all ${isLiveActive ? 'bg-red-500 text-white shadow-lg animate-pulse' : 'bg-stone-900 text-white hover:bg-black shadow-xl'}`}>
                    {isLiveActive ? <Square size={18} fill="currentColor"/> : <Play size={18} fill="currentColor"/>} {t.liveMurshid}
                  </button>
               </div>
               
               <div className="flex-1 overflow-y-auto p-10 space-y-10 custom-scrollbar bg-stone-50/20">
                  {messages.map((msg) => (
                    <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}>
                      <div className={`max-w-[85%] p-8 rounded-[2.5rem] shadow-sm transition-all ${msg.role === 'user' ? 'bg-[#D4A373] text-stone-900 rounded-br-none' : 'bg-white border border-stone-200 text-stone-800 rounded-bl-none shadow-sm'}`}>
                        <div className={`text-lg leading-relaxed whitespace-pre-wrap font-medium ${language === 'ar' ? 'text-right' : ''}`}>{msg.text}</div>
                        <span className="text-[10px] mt-6 block opacity-20 font-black tracking-widest uppercase">{msg.timestamp.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'})}</span>
                      </div>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
               </div>

               <div className="p-8 bg-white border-t border-stone-100 flex gap-6 shrink-0 items-center">
                  <input value={inputText} onChange={e => setInputText(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSendMessage()} className="flex-1 px-10 py-5 bg-stone-50 border-2 border-stone-100 rounded-full focus:ring-4 focus:ring-[#FAF3E0] outline-none text-xl transition-all shadow-inner font-bold" placeholder="Inquire technical guidance" />
                  <button onClick={handleSendMessage} className="w-16 h-16 bg-stone-900 text-white rounded-[1.5rem] hover:bg-black shadow-2xl transition-all flex items-center justify-center shrink-0 border border-white/5"><Send size={28}/></button>
               </div>
            </div>
          </div>
        )}
      </div>

      <input type="file" ref={fileInputRef} className="hidden" onChange={handleFileUpload} accept="image/*" />
    </div>
  );
};
