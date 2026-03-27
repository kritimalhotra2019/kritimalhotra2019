import React from 'react';
import { HARVEST_CALENDAR, TRANSLATIONS } from '../constants';
import { Language } from '../types';

interface Props {
  language: Language;
}

export const HarvestCalendar: React.FC<Props> = ({ language }) => {
  const t = TRANSLATIONS[language];
  const currentMonth = new Date().getMonth();

  return (
    <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
      <div className="p-4 border-b border-stone-100 bg-stone-50 flex justify-between items-center">
        <h3 className="font-bold text-stone-800">{t.harvestCalendar}</h3>
        <span className="text-xs text-stone-500">{t.monthNames[currentMonth]}</span>
      </div>
      <div className="overflow-x-auto p-4">
        <div className="min-w-[600px] space-y-4">
          <div className="flex gap-1 border-b border-stone-100 pb-2">
            <div className="w-40 flex-shrink-0"></div>
            {t.monthNames.map((m, idx) => (
              <div 
                key={m} 
                className={`flex-1 text-[10px] text-center font-bold ${idx === currentMonth ? 'text-green-700 bg-green-50 rounded-t pt-1' : 'text-stone-400'}`}
              >
                {m}
              </div>
            ))}
          </div>
          {HARVEST_CALENDAR.map((event) => (
            <div key={event.crop} className="flex gap-1 items-center">
              <div className="w-40 flex-shrink-0 text-xs font-semibold text-stone-700 truncate pr-2">
                {event.crop}
              </div>
              <div className="flex-1 flex gap-1 h-6">
                {Array.from({ length: 12 }).map((_, idx) => (
                  <div 
                    key={idx} 
                    className={`flex-1 rounded-sm transition-all ${
                      event.months.includes(idx) 
                        ? `${event.color} shadow-sm border border-white/20` 
                        : 'bg-stone-50'
                    } ${idx === currentMonth ? 'ring-2 ring-green-200 ring-inset' : ''}`}
                  >
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="p-3 bg-stone-50 flex gap-4 overflow-x-auto no-scrollbar">
        {['Harvesting', 'Peak', 'Planting', 'Pruning'].map(act => (
          <div key={act} className="flex items-center gap-1.5 whitespace-nowrap">
            <div className={`w-3 h-3 rounded-full ${
              act === 'Harvesting' ? 'bg-green-500' :
              act === 'Peak' ? 'bg-yellow-400' :
              act === 'Planting' ? 'bg-pink-400' : 'bg-blue-400'
            }`}></div>
            <span className="text-[10px] text-stone-500 font-medium">{act}</span>
          </div>
        ))}
      </div>
    </div>
  );
};