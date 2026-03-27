
import React, { useState, useEffect } from 'react';
import { HashRouter as Router } from 'react-router-dom';
import { MarketView } from './components/MarketView';
import { ExtensionView } from './components/ExtensionView';
import { APP_NAME, TRANSLATIONS } from './constants';
import { Language } from './types';
import { Store, Sprout, Home, Menu, X, User, Languages, Sun, ChevronRight, Activity, Map, Truck, TrendingUp, BarChart3, CloudSun } from 'lucide-react';

enum View {
  DASHBOARD = 'dashboard',
  MARKET = 'market',
  EXTENSION = 'extension',
  WEATHER = 'weather'
}

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<View>(View.EXTENSION);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [language, setLanguage] = useState<Language>('en');

  const t = TRANSLATIONS[language];

  useEffect(() => {
    document.documentElement.dir = language === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = language;
  }, [language]);

  const toggleLanguage = () => setLanguage(prev => prev === 'en' ? 'ar' : 'en');

  const renderContent = () => {
    switch (currentView) {
      case View.MARKET: 
        return <div className="p-4 md:p-10 w-full h-full overflow-y-auto"><MarketView language={language} /></div>;
      case View.EXTENSION: 
        // Using a key forces React to remount the component when currentView changes,
        // ensuring the internal activeTab state is properly reset to initialTab.
        return <ExtensionView key="extension-diagnose" language={language} initialTab="diagnose" />;
      case View.WEATHER: 
        return <ExtensionView key="extension-weather" language={language} initialTab="weather" />;
      case View.DASHBOARD:
      default: 
        return <div className="p-4 md:p-10 w-full h-full overflow-y-auto"><Dashboard setCurrentView={setCurrentView} language={language} /></div>;
    }
  };

  return (
    <Router>
      <div className={`min-h-screen bg-stone-50 text-stone-800 flex flex-col md:flex-row font-sans overflow-hidden ${language === 'ar' ? 'font-serif' : ''}`}>
        
        {/* Mobile Header */}
        <div className="md:hidden bg-white shadow-sm p-4 flex justify-between items-center z-50">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-[#D4A373] rounded-lg flex items-center justify-center"><Sprout className="text-white w-5 h-5" /></div>
            <span className="font-black text-lg text-stone-800 tracking-tighter uppercase">{APP_NAME}</span>
          </div>
          <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 bg-stone-50 rounded-lg">{isMobileMenuOpen ? <X size={20}/> : <Menu size={20}/>}</button>
        </div>

        {/* Sidebar */}
        <div className={`fixed inset-y-0 ${language === 'ar' ? 'right-0' : 'left-0'} transform ${isMobileMenuOpen ? 'translate-x-0' : (language === 'ar' ? 'translate-x-full' : '-translate-x-full')} md:relative md:translate-x-0 transition-transform duration-500 ease-in-out w-72 bg-[#1C1917] text-stone-300 flex flex-col z-40 shadow-2xl md:shadow-none border-r border-[#D4A373]/10`}>
          <div className="p-10 hidden md:flex flex-col gap-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-[#D4A373] to-[#A88754] rounded-[1.2rem] flex items-center justify-center shadow-2xl shadow-stone-950/40 border border-white/20"><Sprout className="text-white w-8 h-8" /></div>
              <div>
                <span className="font-black text-3xl text-white tracking-tighter leading-none block italic">AGRISCAPES</span>
                <span className="text-[#D4A373] font-black text-[10px] uppercase tracking-[0.4em] mt-1 block">AlUla Portal</span>
              </div>
            </div>
          </div>

          <nav className="flex-1 px-6 py-4 space-y-3">
            <NavButton active={currentView === View.EXTENSION || currentView === View.WEATHER} onClick={() => { setCurrentView(View.EXTENSION); setIsMobileMenuOpen(false); }} icon={<Activity size={20} />} label={t.extension} />
            <NavButton active={currentView === View.DASHBOARD} onClick={() => { setCurrentView(View.DASHBOARD); setIsMobileMenuOpen(false); }} icon={<Map size={20} />} label={t.overview} />
            <NavButton active={currentView === View.MARKET} onClick={() => { setCurrentView(View.MARKET); setIsMobileMenuOpen(false); }} icon={<Store size={20} />} label={t.marketplace} />
            
            <div className="pt-10">
              <button onClick={toggleLanguage} className="w-full flex items-center justify-between gap-3 px-6 py-5 rounded-[1.5rem] transition-all duration-300 bg-white/5 hover:bg-white/10 text-stone-300 hover:text-white border border-white/5">
                <div className="flex items-center gap-3">
                  <Languages size={18} className="text-[#D4A373]" />
                  <span className="font-black text-xs tracking-[0.15em] uppercase">{t.language}</span>
                </div>
                <ChevronRight size={14} className="opacity-30" />
              </button>
            </div>
          </nav>

          <div className="p-8 border-t border-white/5 bg-black/20">
            <div className="flex items-center gap-4 p-5 rounded-[1.5rem] bg-white/5 border border-white/5">
              <div className="w-12 h-12 rounded-xl bg-stone-800 flex items-center justify-center border border-white/5"><User size={24} className="text-[#D4A373]" /></div>
              <div className="min-w-0">
                <p className="text-sm font-black text-white truncate uppercase italic">CO-OP ADMIN</p>
                <p className="text-[9px] text-stone-500 uppercase font-black tracking-widest mt-0.5">ALULA STATION</p>
              </div>
            </div>
          </div>
        </div>

        <main className="flex-1 overflow-hidden h-full bg-alula-pattern min-w-0">{renderContent()}</main>

        {isMobileMenuOpen && <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-30 md:hidden" onClick={() => setIsMobileMenuOpen(false)} />}
      </div>
    </Router>
  );
};

const NavButton: React.FC<{ active: boolean; onClick: () => void; icon: React.ReactNode; label: string }> = ({ active, onClick, icon, label }) => (
  <button onClick={onClick} className={`w-full flex items-center justify-between px-6 py-5 rounded-[1.5rem] transition-all duration-300 group ${active ? 'bg-[#D4A373] text-stone-900 shadow-2xl shadow-[#D4A373]/20' : 'hover:bg-white/5 text-stone-500 hover:text-white'}`}>
    <div className="flex items-center gap-4">
      <div className={`transition-colors ${active ? 'text-white' : 'text-stone-700 group-hover:text-[#D4A373]'}`}>{icon}</div>
      <span className="font-black text-xs tracking-[0.1em] uppercase">{label}</span>
    </div>
    {active && <div className="w-2 h-2 rounded-full bg-white shadow-white shadow-md"></div>}
  </button>
);

const Dashboard: React.FC<{ setCurrentView: (view: View) => void; language: Language }> = ({ setCurrentView, language }) => {
  const t = TRANSLATIONS[language];
  return (
    <div className="space-y-12 animate-fade-in w-full max-w-7xl mx-auto pb-20">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-10">
        <div>
          <h1 className="text-5xl md:text-7xl font-black text-stone-900 tracking-tighter leading-none italic uppercase">
            <span className="text-[#D4A373]">{t.welcome.split(' ')[0]}</span> {t.welcome.split(' ').slice(1).join(' ')}
          </h1>
          <p className="text-stone-500 mt-6 text-xl font-medium max-w-2xl leading-relaxed">{t.updates}</p>
        </div>
        <div className="text-right hidden md:block">
          <p className="text-2xl font-black text-stone-900 tracking-tighter uppercase">{new Date().toLocaleDateString(language === 'ar' ? 'ar-SA' : 'en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
          <div className="flex items-center gap-3 justify-end mt-3 bg-white p-3 rounded-2xl shadow-sm border border-stone-100">
             <div className="w-2.5 h-2.5 rounded-full bg-green-500 animate-pulse"></div>
             <p className="text-[10px] text-stone-500 font-black uppercase tracking-[0.3em]">Scientific Node Live</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <DashboardCard title={t.cropHealth} value="AI Doctor" subtext="Logic Engine Ready" color="bg-white border-2 border-stone-100" icon={<Sprout className="w-7 h-7 text-[#2D6A4F]" />} onClick={() => setCurrentView(View.EXTENSION)} />
        <DashboardCard title={t.marketPrices} value="Market Pulse" subtext="Regional Value" color="bg-white border-2 border-stone-100" icon={<TrendingUp className="w-7 h-7 text-[#D4A373]" />} onClick={() => setCurrentView(View.MARKET)} />
        <DashboardCard title={t.citrusHarvest} value="Peak Yield" subtext="Oasis Forecast" color="bg-white border-2 border-stone-100" icon={<Sun className="w-7 h-7 text-orange-600" />} onClick={() => setCurrentView(View.MARKET)} />
        <DashboardCard title={t.coopEvents} value="Forecast Pulse" subtext="Agricultural Risk" color="bg-[#1C1917] text-white shadow-2xl" icon={<CloudSun className="w-7 h-7 text-[#D4A373]" />} onClick={() => setCurrentView(View.WEATHER)} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <div className="bg-white border border-[#D4A373]/20 rounded-[3.5rem] p-12 relative overflow-hidden group cursor-pointer shadow-xl transition-all hover:shadow-2xl" onClick={() => setCurrentView(View.EXTENSION)}>
          <div className="absolute top-0 right-0 p-12 opacity-5 scale-150 rotate-12 transition-transform group-hover:rotate-0"><Activity size={240} className="text-[#D4A373]" /></div>
          <div className="relative z-10 flex flex-col h-full justify-between min-h-[320px]">
            <div>
              <span className="bg-[#FAF3E0] text-[#D4A373] text-[10px] font-black uppercase tracking-[0.4em] px-4 py-2 rounded-full mb-10 inline-block border border-[#D4A373]/20 italic">Precision Extension</span>
              <h2 className="text-5xl font-black mb-6 text-stone-900 tracking-tighter leading-none italic uppercase">{t.cropHealth}</h2>
              <p className="text-stone-500 text-xl font-medium max-w-sm leading-relaxed">Neural-path AI for pathological crop health and veterinary triage.</p>
            </div>
            <div className="mt-12 flex items-center gap-4 font-black text-xs uppercase tracking-[0.3em] text-[#D4A373] group-hover:gap-8 transition-all">
               Initialize AI Doctor <ChevronRight size={20} />
            </div>
          </div>
        </div>

        <div className="bg-[#1C1917] rounded-[3.5rem] p-12 text-white relative overflow-hidden group cursor-pointer shadow-3xl min-h-[320px]" onClick={() => setCurrentView(View.MARKET)}>
          <div className="relative z-10 flex flex-col h-full justify-between">
            <div>
              <span className="bg-[#D4A373] text-stone-900 text-[10px] font-black uppercase tracking-[0.4em] px-4 py-2 rounded-full mb-10 inline-block italic">Supply Intelligence</span>
              <h2 className="text-5xl font-black mb-6 tracking-tighter leading-none italic uppercase">Co-op Market</h2>
              <p className="text-stone-400 text-xl font-medium max-w-sm leading-relaxed">Direct trade portal for scientifically verified oasis stock.</p>
            </div>
            <div className="mt-12 flex items-center gap-4 font-black text-xs uppercase tracking-[0.3em] group-hover:gap-8 transition-all text-[#D4A373]">
               Open Marketplace <ChevronRight size={20} />
            </div>
          </div>
          <img src="https://images.unsplash.com/photo-1590664095641-7fa05f689813?auto=format&fit=crop&w=800&q=80" className="absolute top-0 right-0 w-full h-full object-cover opacity-10 group-hover:scale-105 transition-transform duration-1000 grayscale" alt="AlUla" />
        </div>
      </div>
    </div>
  );
};

const DashboardCard: React.FC<{ title: string; value: string; subtext: string; color: string; icon: React.ReactNode; onClick: () => void }> = ({ title, value, subtext, color, icon, onClick }) => (
  <div onClick={onClick} className={`${color} p-10 rounded-[3rem] cursor-pointer hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 group relative overflow-hidden`}>
    <div className="flex justify-between items-start mb-10 relative z-10">
      <div className="p-4 bg-stone-50 rounded-2xl group-hover:bg-[#FAF3E0] transition-colors border border-stone-100">{icon}</div>
    </div>
    <div className="relative z-10">
      <h3 className="text-[10px] font-black text-stone-400 uppercase tracking-[0.3em] mb-3">{title}</h3>
      <div className="text-3xl font-black text-stone-900 tracking-tighter leading-none mb-3 italic">{value}</div>
      <div className="text-xs font-bold text-stone-500 tracking-tight">{subtext}</div>
    </div>
    <div className="absolute -bottom-6 -right-6 opacity-5 rotate-12 group-hover:rotate-0 transition-transform scale-150">{icon}</div>
  </div>
);

export default App;
