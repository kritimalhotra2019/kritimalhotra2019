
import React, { useState, useMemo, useEffect } from 'react';
import { Category, Product, MarketStat, MarketIntelligence, Language } from '../types';
import { TRANSLATIONS, CITIES } from '../constants';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from 'recharts';
import { Search, TrendingUp, Globe, Loader2, FileText, BarChart3, BadgeCheck, MapPin, Phone, MessageSquare, Info, Store, Leaf, Sprout, Wheat, Dog, Droplets, Sun, ShoppingBag, ExternalLink, RefreshCcw, Truck, AlertCircle, Calendar, Users, Activity } from 'lucide-react';
import { geminiService } from '../services/geminiService';

interface Props {
  language: Language;
}

export const MarketView: React.FC<Props> = ({ language }) => {
  const t = TRANSLATIONS[language];
  const [selectedCategory, setSelectedCategory] = useState<Category | 'All'>('All');
  const [selectedProductCity, setSelectedProductCity] = useState<string>('All');
  const [selectedMarketCity, setSelectedMarketCity] = useState<string>('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [isInsightLoading, setIsInsightLoading] = useState(false);
  const [isListingsLoading, setIsListingsLoading] = useState(false);
  const [marketInsight, setMarketInsight] = useState<MarketIntelligence | null>(null);
  const [liveListings, setLiveListings] = useState<Product[]>([]);
  const [insightTab, setInsightTab] = useState<'text' | 'chart'>('text');

  useEffect(() => {
    handleFetchAll();
  }, [selectedCategory, selectedMarketCity]);

  const handleFetchAll = async () => {
    setIsInsightLoading(true);
    setIsListingsLoading(true);
    
    const catQuery = selectedCategory === 'All' ? 'Agricultural' : selectedCategory;
    
    const [insight, listings] = await Promise.all([
      geminiService.getMarketInsights(catQuery, selectedMarketCity),
      geminiService.getLiveCoopListings(catQuery)
    ]);
    
    setMarketInsight(insight);
    setLiveListings(listings);
    
    if (insight.chartData?.length > 0) setInsightTab('chart');
    setIsInsightLoading(false);
    setIsListingsLoading(false);
  };

  const filteredProducts = useMemo(() => {
    return liveListings.filter(p => {
      const matchesCity = selectedProductCity === 'All' || p.city === selectedProductCity;
      const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                            p.farmer.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCity && matchesSearch;
    });
  }, [liveListings, selectedProductCity, searchTerm]);

  const getCategorySymbol = (category: Category | string, productName: string) => {
    const nameLower = productName.toLowerCase();
    if (nameLower.includes('date')) return <Wheat size={64} className="text-amber-800" />;
    if (nameLower.includes('mint') || nameLower.includes('basil')) return <Leaf size={64} className="text-green-600" />;
    if (nameLower.includes('lemon') || nameLower.includes('citrus')) return <Sun size={64} className="text-yellow-500" />;
    switch (category) {
      case Category.MORINGA: return <Sprout size={64} className="text-[#2D6A4F]" />;
      case Category.LIVESTOCK: return <Dog size={64} className="text-stone-600" />;
      case Category.BEEKEEPERS: return <Droplets size={64} className="text-[#F4A261]" />;
      case Category.MINI_MARKET: return <ShoppingBag size={64} className="text-stone-400" />;
      case Category.CITRUS: return <Sun size={64} className="text-orange-400" />;
      default: return <Sprout size={64} className="text-stone-300" />;
    }
  };

  return (
    <div className={`space-y-8 animate-fade-in pb-20 ${language === 'ar' ? 'rtl' : 'ltr'}`}>
      
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-[#D4A373]/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-4 opacity-10"><Wheat size={120} className="text-[#D4A373]" /></div>
        <div className="flex flex-col gap-8 relative z-10">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <div className="w-12 h-12 bg-[#FAF3E0] rounded-2xl flex items-center justify-center border border-[#D4A373]/30">
                  <Store className="text-[#D4A373]" size={28}/>
                </div>
                <h2 className="text-4xl font-black text-stone-900 tracking-tighter">{t.marketplace}</h2>
              </div>
              <p className="text-stone-500 font-medium">Live Intelligence from AlUla Cooperative Hubs</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative">
                <Search className={`absolute ${language === 'ar' ? 'right-4' : 'left-4'} top-1/2 -translate-y-1/2 text-stone-400 w-5 h-5`} />
                <input 
                  type="text" 
                  placeholder={t.searchPlaceholder} 
                  className={`${language === 'ar' ? 'pr-12' : 'pl-12'} pr-6 py-4 border-2 border-stone-100 rounded-2xl outline-none w-full sm:w-80 focus:border-[#D4A373] transition-all font-bold text-stone-700 bg-stone-50/50`} 
                  value={searchTerm} 
                  onChange={e => setSearchTerm(e.target.value)} 
                />
              </div>
              
              <div className="flex items-center gap-3 bg-white px-5 py-4 rounded-2xl border-2 border-stone-100 shadow-sm">
                <MapPin size={20} className="text-[#D4A373]" />
                <select 
                  value={selectedProductCity} 
                  onChange={(e) => setSelectedProductCity(e.target.value)}
                  className="bg-transparent border-none outline-none text-sm font-black text-stone-900 cursor-pointer appearance-none"
                >
                  <option value="All">{t.all} Cities</option>
                  {CITIES.map(city => <option key={city} value={city}>{city}</option>)}
                </select>
              </div>
            </div>
          </div>

          <div className="flex gap-4 overflow-x-auto no-scrollbar pb-2">
            {['All', ...Object.values(Category)].map(cat => (
              <button 
                key={cat} 
                onClick={() => setSelectedCategory(cat as any)} 
                className={`px-8 py-3.5 rounded-2xl whitespace-nowrap text-xs font-black uppercase tracking-widest transition-all ${selectedCategory === cat ? 'bg-[#D4A373] text-white shadow-xl scale-[1.05]' : 'bg-stone-50 text-stone-500 hover:bg-stone-100'}`}
              >
                {cat === 'All' ? t.all : cat}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        <div className="lg:col-span-2 bg-white p-10 rounded-[3rem] border border-stone-200 shadow-sm overflow-hidden flex flex-col">
          <div className="flex justify-between items-start mb-10">
            <div>
              <h3 className="font-black text-3xl text-stone-900 flex items-center gap-4 tracking-tighter">
                <TrendingUp className="text-[#D4A373]" size={32}/> {t.priceGraph}
              </h3>
              <p className="text-stone-400 text-sm font-bold mt-2 uppercase tracking-widest">Real-time Comparison Index</p>
            </div>
            <button onClick={handleFetchAll} className="p-3 bg-stone-50 rounded-xl hover:bg-stone-100 transition-colors">
               <RefreshCcw size={18} className={`${isInsightLoading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          <div className="flex-1 h-80 min-h-[350px]">
            {isInsightLoading ? (
              <div className="flex flex-col items-center justify-center h-full gap-4 opacity-30">
                <Loader2 size={48} className="animate-spin text-[#D4A373]"/>
                <p className="font-black text-[10px] uppercase tracking-widest">Fetching live indices</p>
              </div>
            ) : marketInsight?.chartData && marketInsight.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                 <BarChart data={marketInsight.chartData} margin={{ bottom: 70 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9"/>
                    <XAxis dataKey="product" stroke="#64748b" fontSize={9} fontWeight={900} axisLine={false} tickLine={false} interval={0} angle={-45} textAnchor="end" />
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 9, fontWeight: 900, fill: '#94a3b8'}} />
                    <Tooltip cursor={{fill: 'rgba(212,163,115,0.05)'}} contentStyle={{borderRadius: '24px', border: 'none', boxShadow: '0 25px 50px -12px rgb(0 0 0 / 0.1)'}} />
                    <Legend verticalAlign="top" height={36}/>
                    <Bar dataKey="alulaPrice" fill="#D4A373" name="AlUla (Live)" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="ksaPrice" fill="#64748b" name="National (Avg)" radius={[4, 4, 0, 0]} />
                 </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex flex-col items-center justify-center h-full opacity-20 border-2 border-dashed border-stone-200 rounded-[2rem]">
                <BarChart3 size={64}/>
                <p className="font-black text-xs uppercase tracking-widest mt-4">No data found for this segment</p>
              </div>
            )}
          </div>
          <div className="mt-8 pt-8 border-t border-stone-100 flex items-center gap-4 bg-[#FAF3E0]/30 p-6 rounded-2xl">
            <AlertCircle className="text-[#D4A373]" size={24} />
            <p className="text-sm font-bold text-stone-700">
              <span className="text-[#D4A373] uppercase tracking-widest text-[10px] block mb-1">Live Note</span>
              Values are synthesized from the latest available Saudi market reports and news
            </p>
          </div>
        </div>

        <div className="bg-[#1C1917] text-white p-10 rounded-[3rem] flex flex-col relative overflow-hidden shadow-2xl border-b-8 border-[#D4A373]">
          <div className="relative z-10 flex flex-col h-full">
            <div className="flex justify-between items-center mb-10">
              <h3 className="text-2xl font-black flex items-center gap-3 tracking-tighter italic">
                <Globe className="text-[#D4A373]" size={28}/> {t.analysis}
              </h3>
              <div className="bg-white/10 px-4 py-2 rounded-2xl border border-white/5 flex items-center gap-3">
                <MapPin size={14} className="text-[#D4A373]" />
                <span className="text-[10px] font-black uppercase tracking-widest">{selectedMarketCity === 'All' ? 'National' : selectedMarketCity}</span>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto text-stone-300 custom-scrollbar pr-2 pb-6">
              {isInsightLoading ? (
                <div className="flex flex-col items-center justify-center h-full gap-4 opacity-50">
                  <Loader2 size={32} className="animate-spin text-[#D4A373]"/>
                  <p className="font-black text-[9px] uppercase tracking-widest">Synthesizing macro-trends</p>
                </div>
              ) : marketInsight ? (
                <div className="space-y-6">
                   <p className="text-sm leading-relaxed whitespace-pre-line italic border-l-2 border-[#D4A373] pl-6 animate-fade-in">{marketInsight.text}</p>
                   {marketInsight.sources.length > 0 && (
                     <div className="pt-6 border-t border-white/10">
                       <p className="text-[9px] font-black uppercase tracking-widest text-stone-500 mb-4">Grounding Context</p>
                       <div className="flex flex-wrap gap-2">
                         {marketInsight.sources.slice(0, 3).map((url, i) => (
                           <a key={i} href={url} target="_blank" rel="noreferrer" className="bg-white/5 hover:bg-white/10 p-2 rounded-lg text-[8px] font-black truncate max-w-full block border border-white/5">
                             <ExternalLink size={10} className="inline mr-1"/> {new URL(url).hostname}
                           </a>
                         ))}
                       </div>
                     </div>
                   )}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full opacity-20">
                   <FileText size={48} />
                </div>
              )}
            </div>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#D4A373]/10 rounded-full blur-[120px] -mr-32 -mt-32"></div>
        </div>
      </div>

      <div className="pt-10">
        <div className="flex items-center gap-4 mb-10">
          <h3 className="text-4xl font-black text-stone-900 tracking-tighter uppercase italic">Live Coop Listings</h3>
          <div className="h-px flex-1 bg-stone-200"></div>
          <span className="text-[11px] font-black text-[#D4A373] uppercase tracking-[0.3em]">
            {isListingsLoading ? 'Syncing' : `${filteredProducts.length} REAL-TIME OPPORTUNITIES`}
          </span>
        </div>
        
        {isListingsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-96 bg-stone-100 rounded-[3rem] animate-pulse"></div>
            ))}
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-10">
            {filteredProducts.map(product => (
              <div key={product.id} className="bg-white rounded-[3rem] shadow-sm border border-stone-200 overflow-hidden hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 group flex flex-col relative">
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-[#D4A373] via-[#E9C46A] to-[#D4A373]"></div>
                
                <div className={`relative h-64 flex items-center justify-center bg-stone-50 overflow-hidden`}>
                  <div className="relative z-10 transform group-hover:scale-110 transition-transform duration-700">
                    {getCategorySymbol(product.category, product.name)}
                  </div>
                  <div className="absolute inset-0 opacity-[0.03] pointer-events-none bg-alula-pattern"></div>
                  <div className="absolute bottom-6 right-6 bg-white/90 backdrop-blur-xl px-4 py-2 rounded-2xl shadow-xl border border-stone-100 flex items-center gap-2">
                    <MapPin size={12} className="text-[#D4A373]" />
                    <span className="text-[10px] font-black uppercase tracking-widest">{product.city}</span>
                  </div>
                </div>
                
                <div className="p-10 flex-1 flex flex-col">
                  <div className="mb-6">
                    <h3 className="font-black text-stone-900 text-2xl tracking-tighter mb-1 truncate group-hover:text-[#D4A373] transition-colors uppercase italic">{product.name}</h3>
                    <div className="flex items-center gap-2 text-[9px] text-stone-400 font-black uppercase tracking-widest">
                      <BadgeCheck size={12} className="text-green-600"/> Verified Origin
                    </div>
                  </div>

                  <div className="flex justify-between items-end mb-8 bg-stone-50 p-6 rounded-[2rem] border border-stone-100">
                    <div>
                      <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest mb-1">Current Price</p>
                      <p className="text-2xl font-black text-stone-900 tracking-tighter leading-none">SAR {product.price}</p>
                    </div>
                    <p className="text-[9px] font-black text-stone-400 uppercase tracking-widest">/{product.unit}</p>
                  </div>

                  <div className="space-y-4 mb-8">
                    <div className="flex flex-col gap-3">
                      <p className="text-[10px] font-black text-stone-400 uppercase tracking-widest">Source Entity</p>
                      <p className="text-sm font-bold text-stone-700 leading-tight">{product.farmer}</p>
                      {product.contacts.whatsapp && (
                        <a href={`https://wa.me/${product.contacts.whatsapp}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 text-stone-500 hover:text-[#25D366] transition-colors">
                          <MessageSquare size={14} className="text-[#25D366]" /> <span className="text-xs font-bold">WhatsApp Inquiry</span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="mt-auto">
                    <div className="w-full bg-[#1C1917] text-[#D4A373] py-5 rounded-[1.5rem] text-[10px] font-black uppercase tracking-[0.4em] flex items-center justify-center gap-3 shadow-xl border border-white/5">
                      LIVE LISTING <Activity size={14} className="animate-pulse" />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-20 bg-stone-100 rounded-[3rem] border-2 border-dashed border-stone-200 text-center">
             <ShoppingBag size={64} className="mx-auto text-stone-300 mb-6" />
             <p className="text-stone-400 font-black uppercase tracking-[0.2em]">No live {selectedCategory} listings currently active in AlUla</p>
          </div>
        )}
      </div>
    </div>
  );
};
