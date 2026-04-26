/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Search, 
  MapPin, 
  Hotel, 
  Users, 
  Compass, 
  Gem, 
  UserCheck, 
  Utensils, 
  Star, 
  Loader2, 
  Globe, 
  Instagram, 
  Music2, 
  Map as MapIcon,
  ChevronRight,
  Info,
  Home
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { 
  getTourismIntelligence, 
  type ServiceType, 
  type SearchMode, 
  type IntelligenceRequest 
} from './services/gemini';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const SERVICE_OPTIONS: { id: ServiceType; label: string; icon: React.ReactNode }[] = [
  { id: 'accommodation', label: 'Accommodation', icon: <Hotel className="w-4 h-4" /> },
  { id: 'local_operators', label: 'Local Operators', icon: <Users className="w-4 h-4" /> },
  { id: 'experiences', label: 'Experiences', icon: <Star className="w-4 h-4" /> },
  { id: 'hidden_gems', label: 'Hidden Gems', icon: <Gem className="w-4 h-4" /> },
  { id: 'tourist_guides', label: 'Tourist Guides', icon: <UserCheck className="w-4 h-4" /> },
  { id: 'workshops', label: 'Workshops', icon: <Utensils className="w-4 h-4" /> },
  { id: 'must_visit', label: 'Must Visit', icon: <Compass className="w-4 h-4" /> },
  { id: 'home_stay', label: 'Home Stay', icon: <Home className="w-4 h-4" /> },
];

const ACCOMMODATION_TYPES = [
  'Hotels', 'Boutique', 'Hostels', 'Unique Stays', 'Apartments', 'Resorts', 'Villas'
];

export default function App() {
  const [location, setLocation] = useState('');
  const [mode, setMode] = useState<SearchMode>('service');
  const [serviceType, setServiceType] = useState<ServiceType>('accommodation');
  const [accommodationType, setAccommodationType] = useState<string>('');
  const [experienceQuery, setExperienceQuery] = useState<string>('');
  const [workshopQuery, setWorkshopQuery] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [loadMoreLoading, setLoadMoreLoading] = useState(false);
  const [results, setResults] = useState<Record<string, { text: string; grounding: any[] } | null>>({});
  const [loadingStates, setLoadingStates] = useState<Record<string, boolean>>({});
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | undefined>();

  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setUserLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          });
        },
        (error) => console.error('Geolocation error:', error)
      );
    }
  }, []);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!location.trim()) return;

    setLoading(true);
    
    if (mode === 'service') {
      // Clear previous service results
      setResults({});
      
      // Scrape all services in parallel
      const newLoadingStates: Record<string, boolean> = {};
      SERVICE_OPTIONS.forEach(s => newLoadingStates[s.id] = true);
      setLoadingStates(newLoadingStates);

      const promises = SERVICE_OPTIONS.map(async (s) => {
        try {
          const data = await getTourismIntelligence({
            location,
            mode: 'service',
            serviceType: s.id,
            subType: s.id === 'accommodation' ? accommodationType : undefined,
            query: s.id === 'experiences' ? experienceQuery : (s.id === 'workshops' ? workshopQuery : undefined),
          }, userLocation);
          setResults(prev => ({ ...prev, [s.id]: data }));
        } catch (error) {
          console.error(`Search error for ${s.id}:`, error);
        } finally {
          setLoadingStates(prev => ({ ...prev, [s.id]: false }));
        }
      });

      await Promise.all(promises);
    } else {
      // Single mode search
      setLoadingStates({ [mode]: true });
      try {
        const data = await getTourismIntelligence({
          location,
          mode,
        }, userLocation);
        setResults(prev => ({ ...prev, [mode]: data }));
      } catch (error) {
        console.error(`Search error for ${mode}:`, error);
      } finally {
        setLoadingStates({ [mode]: false });
      }
    }
    
    setLoading(false);
  };

  const handleLoadMore = async () => {
    if (!location.trim() || loadMoreLoading) return;

    setLoadMoreLoading(true);
    const currentKey = mode === 'service' ? serviceType : mode;
    
    try {
      const data = await getTourismIntelligence({
        location,
        mode,
        serviceType: mode === 'service' ? serviceType : undefined,
        subType: serviceType === 'accommodation' ? accommodationType : undefined,
        query: serviceType === 'experiences' ? experienceQuery : (serviceType === 'workshops' ? workshopQuery : undefined),
        loadMore: true,
      }, userLocation);

      setResults(prev => {
        const existing = prev[currentKey];
        if (!existing) return { ...prev, [currentKey]: data };
        return {
          ...prev,
          [currentKey]: {
            text: existing.text + "\n\n---\n\n" + data.text,
            grounding: [...existing.grounding, ...data.grounding]
          }
        };
      });
    } catch (error) {
      console.error('Load more error:', error);
    } finally {
      setLoadMoreLoading(false);
    }
  };

  const currentResult = mode === 'service' ? results[serviceType] : results[mode];
  const isCurrentLoading = mode === 'service' ? loadingStates[serviceType] : loadingStates[mode];

  return (
    <div className="min-h-screen flex flex-col">
      {/* Header */}
      <header className="h-16 border-b border-slate-200 bg-white flex items-center px-6 sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Globe className="text-white w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">VoyageIntel</h1>
        </div>
        <div className="ml-auto flex items-center gap-4 text-xs font-medium text-slate-500 uppercase tracking-widest">
          <span className="flex items-center gap-1"><Instagram className="w-3 h-3" /> Instagram</span>
          <span className="flex items-center gap-1"><Music2 className="w-3 h-3" /> TikTok</span>
          <span className="flex items-center gap-1"><MapIcon className="w-3 h-3" /> Maps</span>
        </div>
      </header>

      <main className="flex-1 max-w-6xl mx-auto w-full p-6 md:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Column: Controls */}
          <div className="lg:col-span-4 space-y-6">
            <section className="glass-panel p-6 rounded-2xl space-y-6">
              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">
                  Destination
                </label>
                <form onSubmit={handleSearch} className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input 
                    type="text"
                    placeholder="e.g. Kyoto, Japan"
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all bg-slate-50"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                  />
                </form>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 block">
                  Intelligence Mode
                </label>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { id: 'service', label: 'By Service', icon: <Search className="w-4 h-4" /> },
                    { id: 'city_guide', label: 'City Guide', icon: <MapIcon className="w-4 h-4" /> },
                    { id: 'destination_guide', label: 'Destination Guide', icon: <Globe className="w-4 h-4" /> },
                  ].map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setMode(m.id as SearchMode)}
                      className={cn(
                        "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all text-left relative overflow-hidden",
                        mode === m.id 
                          ? "bg-blue-600 text-white shadow-lg shadow-blue-200" 
                          : "bg-white text-slate-600 hover:bg-slate-50 border border-slate-200"
                      )}
                    >
                      {m.icon}
                      {m.label}
                      {loadingStates[m.id] && (
                        <Loader2 className="ml-auto w-4 h-4 animate-spin opacity-50" />
                      )}
                      {results[m.id] && !loadingStates[m.id] && mode !== m.id && (
                        <div className="ml-auto w-2 h-2 bg-green-500 rounded-full" />
                      )}
                      {mode === m.id && !loadingStates[m.id] && <ChevronRight className="ml-auto w-4 h-4" />}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {mode === 'service' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-3"
                  >
                    <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">
                      Service Type
                    </label>
                    <div className="grid grid-cols-1 gap-1.5">
                      {SERVICE_OPTIONS.map((s) => (
                        <div key={s.id} className="space-y-2">
                          <button
                            onClick={() => setServiceType(s.id)}
                            className={cn(
                              "w-full flex items-center gap-3 px-4 py-2 rounded-lg text-sm transition-all relative",
                              serviceType === s.id 
                                ? "bg-blue-50 text-blue-600 font-semibold border border-blue-100" 
                                : "text-slate-500 hover:bg-slate-50"
                            )}
                          >
                            {s.icon}
                            <span className="flex-1 text-left">{s.label}</span>
                            {loadingStates[s.id] && (
                              <Loader2 className="w-3 h-3 animate-spin opacity-50" />
                            )}
                            {results[s.id] && !loadingStates[s.id] && (
                              <div className="w-1.5 h-1.5 bg-green-500 rounded-full" />
                            )}
                          </button>

                          {/* Sub-options for Accommodation */}
                          {serviceType === 'accommodation' && s.id === 'accommodation' && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="pl-8 flex flex-wrap gap-1"
                            >
                              {ACCOMMODATION_TYPES.map(type => (
                                <button
                                  key={type}
                                  onClick={() => setAccommodationType(type === accommodationType ? '' : type)}
                                  className={cn(
                                    "text-[10px] px-2 py-1 rounded border transition-all",
                                    accommodationType === type 
                                      ? "bg-blue-600 text-white border-blue-600" 
                                      : "bg-white text-slate-500 border-slate-200 hover:border-blue-300"
                                  )}
                                >
                                  {type}
                                </button>
                              ))}
                            </motion.div>
                          )}

                          {/* Search for Experiences */}
                          {serviceType === 'experiences' && s.id === 'experiences' && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="pl-8"
                            >
                              <div className="relative">
                                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                                <input 
                                  type="text"
                                  placeholder="Search experiences..."
                                  className="w-full pl-7 pr-2 py-1.5 text-xs rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                                  value={experienceQuery}
                                  onChange={(e) => setExperienceQuery(e.target.value)}
                                />
                              </div>
                            </motion.div>
                          )}

                          {/* Search for Workshops */}
                          {serviceType === 'workshops' && s.id === 'workshops' && (
                            <motion.div 
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="pl-8"
                            >
                              <div className="relative">
                                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-400" />
                                <input 
                                  type="text"
                                  placeholder="Search workshops (e.g. pottery, cooking)..."
                                  className="w-full pl-7 pr-2 py-1.5 text-xs rounded border border-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500/20 focus:border-blue-500 bg-white"
                                  value={workshopQuery}
                                  onChange={(e) => setWorkshopQuery(e.target.value)}
                                />
                              </div>
                            </motion.div>
                          )}
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                onClick={() => handleSearch()}
                disabled={loading || !location}
                className="w-full py-4 bg-slate-900 text-white rounded-xl font-bold hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    Analyzing Data...
                  </>
                ) : (
                  <>
                    <Search className="w-5 h-5" />
                    Generate Intelligence
                  </>
                )}
              </button>
            </section>

            <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 flex gap-3">
              <Info className="w-5 h-5 text-blue-500 shrink-0" />
              <p className="text-xs text-blue-700 leading-relaxed">
                VoyageIntel uses real-time search grounding to analyze web content, social media trends (Instagram/TikTok), and Google Maps data for the most up-to-date tourism intelligence.
              </p>
            </div>
          </div>

          {/* Right Column: Results */}
          <div className="lg:col-span-8">
            <AnimatePresence mode="wait">
              {isCurrentLoading ? (
                <motion.div 
                  key="loading"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center text-center space-y-4 glass-panel rounded-3xl"
                >
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-blue-100 border-t-blue-600 rounded-full animate-spin"></div>
                    <Globe className="absolute inset-0 m-auto w-6 h-6 text-blue-600 animate-pulse" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Gathering Intelligence</h3>
                    <p className="text-slate-500 text-sm max-w-xs mx-auto">
                      Scraping web sources, social media trends, and mapping data for {location}...
                    </p>
                  </div>
                </motion.div>
              ) : currentResult ? (
                <motion.div
                  key={mode === 'service' ? serviceType : mode}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="glass-panel p-8 md:p-12 rounded-3xl"
                >
                  <div className="flex items-center gap-3 mb-8 pb-6 border-b border-slate-100">
                    <div className="p-3 bg-blue-50 rounded-2xl">
                      {mode === 'service' ? SERVICE_OPTIONS.find(s => s.id === serviceType)?.icon : <Globe className="w-6 h-6 text-blue-600" />}
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900 capitalize">
                        {mode === 'service' ? serviceType.replace('_', ' ') : mode.replace('_', ' ')}
                      </h2>
                      <p className="text-slate-500 text-sm flex items-center gap-1">
                        <MapPin className="w-3 h-3" /> {location}
                      </p>
                    </div>
                  </div>

                  <div className="markdown-body prose prose-slate max-w-none">
                    <Markdown>{currentResult.text}</Markdown>
                  </div>

                  {/* Load More Button */}
                  <div className="mt-10 flex justify-center">
                    <button
                      onClick={handleLoadMore}
                      disabled={loadMoreLoading}
                      className="px-6 py-2.5 rounded-full border border-slate-200 text-sm font-semibold text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all flex items-center gap-2 disabled:opacity-50"
                    >
                      {loadMoreLoading ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          Finding more...
                        </>
                      ) : (
                        <>
                          <ChevronRight className="w-4 h-4 rotate-90" />
                          Load More Recommendations
                        </>
                      )}
                    </button>
                  </div>

                  {currentResult.grounding && currentResult.grounding.length > 0 && (
                    <div className="mt-12 pt-8 border-t border-slate-100">
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-4">Sources & Grounding</h4>
                      <div className="flex flex-wrap gap-2">
                        {currentResult.grounding.map((chunk: any, i: number) => (
                          chunk.web && (
                            <a 
                              key={i}
                              href={chunk.web.uri}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[10px] bg-slate-100 hover:bg-slate-200 text-slate-600 px-2 py-1 rounded transition-colors flex items-center gap-1"
                            >
                              <Globe className="w-2 h-2" />
                              {chunk.web.title || 'Source'}
                            </a>
                          )
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="h-full min-h-[400px] flex flex-col items-center justify-center text-center space-y-6 border-2 border-dashed border-slate-200 rounded-3xl p-10"
                >
                  <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center">
                    <Compass className="w-10 h-10 text-slate-300" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-slate-900">Ready for Exploration</h3>
                    <p className="text-slate-500 max-w-sm mx-auto mt-2">
                      Enter a destination and select a mode to generate real-time tourism intelligence powered by AI.
                    </p>
                  </div>
                  <div className="flex gap-4">
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                        <Instagram className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Social</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                        <MapIcon className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Maps</span>
                    </div>
                    <div className="flex flex-col items-center gap-1">
                      <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                        <Globe className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-bold text-slate-400 uppercase">Web</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </main>

      <footer className="py-8 border-t border-slate-200 bg-white text-center">
        <p className="text-sm text-slate-400">
          VoyageIntel &copy; 2026 &bull; Powered by Google Gemini Intelligence
        </p>
      </footer>
    </div>
  );
}
