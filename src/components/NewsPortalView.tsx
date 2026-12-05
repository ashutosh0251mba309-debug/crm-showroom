import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Calendar,
  CarFront,
  ExternalLink,
  Newspaper,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Zap,
} from 'lucide-react';
import { useCRM } from '../context/CRMContext';
import {
  fetchLiveAutoNewsWithAI,
  type GroundedSourceLink,
} from '../services/aiClient';
import type { FuelPreference, NewsCategory } from '../types/crm';
import { LeadFormModal, ModalShell } from './Modals';

type NewsFilter = 'All' | NewsCategory | 'Saved';

export const NewsPortalView: React.FC = () => {
  const {
    newsArticles,
    upcomingCars,
    canManageTeam,
    mergeLiveNewsFeed,
    addNewsArticle,
    toggleBookmarkNews,
    deleteNewsArticle,
    addUpcomingCar,
    incrementUpcomingWatchlist,
    deleteUpcomingCar,
  } = useCRM();

  const [categoryFilter, setCategoryFilter] = useState<NewsFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [liveTopic, setLiveTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [groundedSources, setGroundedSources] = useState<GroundedSourceLink[]>([]);

  const [postModalOpen, setPostModalOpen] = useState(false);
  const [upcomingModalOpen, setUpcomingModalOpen] = useState(false);
  const [leadModalOpen, setLeadModalOpen] = useState(false);

  // Post article form
  const [postTitle, setPostTitle] = useState('');
  const [postCategory, setPostCategory] = useState<NewsCategory>('Showroom Bulletin');
  const [postSummary, setPostSummary] = useState('');
  const [postImpact, setPostImpact] = useState('Showroom Advisory');

  // Add upcoming car form
  const [carBrand, setCarBrand] = useState('');
  const [carModel, setCarModel] = useState('');
  const [carBody, setCarBody] = useState('SUV');
  const [carPowertrain, setCarPowertrain] = useState<FuelPreference | 'Hybrid'>('EV');
  const [carLaunch, setCarLaunch] = useState('Q1 2027');
  const [carPrice, setCarPrice] = useState('Rs. 14.5L - 19.0L');
  const [carHighlights, setCarHighlights] = useState('');

  const handleFetchLiveNews = async (customTopic?: string) => {
    if (loading) return;
    setLoading(true);
    setError('');
    try {
      const res = await fetchLiveAutoNewsWithAI(customTopic ?? (liveTopic.trim() || undefined));
      mergeLiveNewsFeed(res.articles, res.upcomingCars);
      setGroundedSources(res.groundedSources);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to fetch live automotive news right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  const filteredArticles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return newsArticles.filter((a) => {
      if (categoryFilter === 'Saved' && !a.bookmarked) return false;
      if (
        categoryFilter !== 'All' &&
        categoryFilter !== 'Saved' &&
        a.category !== categoryFilter
      ) {
        return false;
      }
      if (q) {
        const hay = `${a.title} ${a.summary} ${a.sourceName} ${a.impactTag}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [categoryFilter, newsArticles, searchQuery]);

  const filteredUpcoming = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return upcomingCars;
    return upcomingCars.filter((c) =>
      `${c.brand} ${c.modelName} ${c.bodyType} ${c.powertrain} ${c.highlights}`
        .toLowerCase()
        .includes(q)
    );
  }, [searchQuery, upcomingCars]);

  const handlePublishArticle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle.trim() || !postSummary.trim()) return;
    addNewsArticle({
      title: postTitle.trim(),
      summary: postSummary.trim(),
      category: postCategory,
      sourceName: 'DriveIQ Showroom Desk',
      impactTag: postImpact.trim() || 'Team Update',
    });
    setPostTitle('');
    setPostSummary('');
    setPostModalOpen(false);
  };

  const handleAddUpcoming = (e: React.FormEvent) => {
    e.preventDefault();
    if (!carBrand.trim() || !carModel.trim()) return;
    addUpcomingCar({
      brand: carBrand.trim(),
      modelName: carModel.trim(),
      bodyType: carBody,
      powertrain: carPowertrain,
      expectedLaunch: carLaunch.trim() || 'Coming Soon',
      estimatedPriceRange: carPrice.trim() || 'TBD',
      highlights: carHighlights.trim() || 'Upcoming showroom watch model.',
    });
    setCarBrand('');
    setCarModel('');
    setCarHighlights('');
    setUpcomingModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#0A2540]">
            Automotive News &amp; Upcoming Cars Portal
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Live market updates, new cars coming soon, EV/finance briefings, and pre-launch customer interest radar
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canManageTeam && (
            <>
              <button
                type="button"
                onClick={() => setPostModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#0B5FFF]" />
                Post Update
              </button>
              <button
                type="button"
                onClick={() => setUpcomingModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-blue-200 bg-white text-xs font-semibold text-[#0A2540] hover:bg-[#E8F1FF] cursor-pointer"
              >
                <CarFront className="w-3.5 h-3.5 text-[#0B5FFF]" />
                Add Upcoming Car
              </button>
            </>
          )}

          <button
            type="button"
            disabled={loading}
            onClick={() => void handleFetchLiveNews()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Fetching Live News...' : 'Fetch Live Car News'}
          </button>
        </div>
      </div>

      {/* Live Web Search Topic Bar */}
      <div className="bg-white rounded-2xl border border-blue-100 p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Sparkles className="w-4 h-4 text-[#0B5FFF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={liveTopic}
            onChange={(e) => setLiveTopic(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void handleFetchLiveNews(liveTopic);
            }}
            placeholder="Search live web auto updates (e.g. upcoming EV SUVs in India 2026, hybrid launches, auto loan rates)..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F4F8FF] border border-blue-100 rounded-xl focus:outline-none focus:bg-white focus:border-[#0B5FFF]"
          />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {['Upcoming EVs', 'New SUV Launches', 'Auto Finance Rates'].map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={loading}
              onClick={() => {
                setLiveTopic(preset);
                void handleFetchLiveNews(preset);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-[11px] font-semibold hover:bg-[#0B5FFF] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
            >
              {preset}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void handleFetchLiveNews()}
            className="px-3 py-1 rounded-lg bg-white border border-red-200 font-semibold cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* UPCOMING CARS COMING SOON RADAR */}
      <div className="bg-white rounded-2xl border border-blue-100 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-[#0B5FFF]" />
            <div>
              <h2 className="text-sm font-bold text-[#0A2540]">
                New Cars Coming Soon Radar ({filteredUpcoming.length})
              </h2>
              <p className="text-xs text-slate-500">
                Track upcoming launches, log customer pre-launch demand, and capture early leads
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setLeadModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#E8F1FF] text-[#0B5FFF] text-xs font-semibold hover:bg-[#0B5FFF] hover:text-white transition-colors cursor-pointer self-start sm:self-auto"
          >
            <UserPlus className="w-3.5 h-3.5" />
            Capture Pre-Launch Lead
          </button>
        </div>

        {loading && filteredUpcoming.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-44 rounded-xl bg-[#F4F8FF] animate-pulse border border-blue-100" />
            ))}
          </div>
        ) : filteredUpcoming.length === 0 ? (
          <div className="p-8 rounded-xl bg-[#F4F8FF] border border-blue-100 text-center space-y-3">
            <CarFront className="w-7 h-7 text-[#0B5FFF] mx-auto" />
            <div className="text-xs font-semibold text-[#0A2540]">
              No upcoming launches loaded yet
            </div>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              Pull the latest car launches and upcoming models from live web search, or add an expected launch manually.
            </p>
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleFetchLiveNews()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B5FFF] text-white text-xs font-semibold hover:bg-[#094ACC] disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Fetch Live Car News &amp; Upcoming Models
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {filteredUpcoming.map((car) => (
              <div
                key={car.id}
                className="rounded-xl border border-blue-100 bg-[#F4F8FF]/60 p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-semibold text-[#0B5FFF]">
                        {car.brand} · {car.bodyType} · {car.powertrain}
                      </div>
                      <h3 className="text-sm font-bold text-[#0A2540] mt-0.5">
                        {car.modelName}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => deleteUpcomingCar(car.id)}
                      className="p-1 rounded text-slate-400 hover:text-red-600 cursor-pointer"
                      title="Remove from radar"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-blue-100">
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <Calendar className="w-3 h-3 text-[#0B5FFF]" />
                      {car.expectedLaunch}
                    </span>
                    <span className="font-mono-num font-bold text-[#0A2540]">
                      {car.estimatedPriceRange}
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{car.highlights}</p>
                </div>

                <div className="pt-2 border-t border-blue-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => incrementUpcomingWatchlist(car.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-blue-200 text-[11px] font-semibold text-[#0B5FFF] hover:bg-[#0B5FFF] hover:text-white transition-colors cursor-pointer"
                  >
                    + Watchlist ({car.watchlistCount})
                  </button>
                  {car.sourceUrl && (
                    <a
                      href={car.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-[#0B5FFF]"
                    >
                      Source
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* NEWS FILTER + ARTICLES FEED */}
      <div className="space-y-4">
        <div className="bg-white rounded-2xl border border-blue-100 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1">
            {(
              ['All', 'New Launch', 'Market & EV', 'Policy & Finance', 'Showroom Bulletin', 'Saved'] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  categoryFilter === cat
                    ? 'bg-[#0B5FFF] text-white'
                    : 'text-slate-600 hover:bg-[#F4F8FF]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter loaded updates..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F4F8FF] border border-blue-100 rounded-lg focus:outline-none focus:border-[#0B5FFF]"
            />
          </div>
        </div>

        {loading && filteredArticles.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="h-36 rounded-2xl bg-white border border-blue-100 animate-pulse" />
            ))}
          </div>
        ) : filteredArticles.length === 0 ? (
          <div className="bg-white rounded-2xl border border-blue-100 p-10 text-center space-y-2">
            <Newspaper className="w-8 h-8 text-[#0B5FFF] mx-auto" />
            <div className="text-sm font-semibold text-[#0A2540]">
              No automotive news articles in this view
            </div>
            <p className="text-xs text-slate-500">
              Click Fetch Live Car News to load fresh automotive headlines, or adjust your category filter.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredArticles.map((article) => (
              <article
                key={article.id}
                className="bg-white rounded-2xl border border-blue-100 p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      {article.category} · {article.publishedAt} · {article.impactTag}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleBookmarkNews(article.id)}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          article.bookmarked
                            ? 'bg-[#E8F1FF] text-[#0B5FFF]'
                            : 'text-slate-400 hover:text-[#0B5FFF]'
                        }`}
                        title="Bookmark article"
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteNewsArticle(article.id)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 cursor-pointer"
                        title="Delete article"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <h3 className="text-sm font-bold text-[#0A2540] leading-snug">
                    {article.title}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{article.summary}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <span className="text-slate-500 font-medium">{article.sourceName}</span>
                  {article.sourceUrl && (
                    <a
                      href={article.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#0B5FFF] hover:underline"
                    >
                      Read Source
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      {/* Grounded Google Search Sources */}
      {groundedSources.length > 0 && (
        <div className="bg-white rounded-2xl border border-blue-100 p-4">
          <div className="text-xs font-semibold text-[#0A2540] mb-2">
            Verified Web Sources (Google Search Grounding)
          </div>
          <div className="flex flex-wrap gap-3 text-xs">
            {groundedSources.map((src, idx) => (
              <a
                key={`${src.uri}_${idx}`}
                href={src.uri}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#0B5FFF] hover:underline"
              >
                <span>{src.title}</span>
                <ExternalLink className="w-3 h-3 shrink-0" />
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Post Showroom Update Modal */}
      {postModalOpen && (
        <ModalShell
          title="Publish Showroom News Update"
          subtitle="Share launch notes, discount schemes, or OEM news with your sales team"
          onClose={() => setPostModalOpen(false)}
          maxWidth="max-w-lg"
        >
          <form onSubmit={handlePublishArticle} className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Headline *</label>
              <input
                type="text"
                required
                value={postTitle}
                onChange={(e) => setPostTitle(e.target.value)}
                placeholder="e.g. Q1 EV Finance Rate Reduced to 8.35%"
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Category</label>
                <select
                  value={postCategory}
                  onChange={(e) => setPostCategory(e.target.value as NewsCategory)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                >
                  <option value="Showroom Bulletin">Showroom Bulletin</option>
                  <option value="New Launch">New Launch</option>
                  <option value="Market & EV">Market &amp; EV</option>
                  <option value="Policy & Finance">Policy &amp; Finance</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Takeaway Tag</label>
                <input
                  type="text"
                  value={postImpact}
                  onChange={(e) => setPostImpact(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Summary *</label>
              <textarea
                rows={4}
                required
                value={postSummary}
                onChange={(e) => setPostSummary(e.target.value)}
                placeholder="Details for sales executives and customer advisors..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPostModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold hover:bg-[#094ACC] cursor-pointer"
              >
                Publish Update
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {/* Add Upcoming Car Modal */}
      {upcomingModalOpen && (
        <ModalShell
          title="Add Upcoming Car to Launch Radar"
          subtitle="Track pre-launch demand for new models coming soon"
          onClose={() => setUpcomingModalOpen(false)}
          maxWidth="max-w-lg"
        >
          <form onSubmit={handleAddUpcoming} className="space-y-3 text-xs">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Brand *</label>
                <input
                  type="text"
                  required
                  value={carBrand}
                  onChange={(e) => setCarBrand(e.target.value)}
                  placeholder="e.g. Nova / Tata / Hyundai"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Model Name *</label>
                <input
                  type="text"
                  required
                  value={carModel}
                  onChange={(e) => setCarModel(e.target.value)}
                  placeholder="e.g. Sierra EV AWD"
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Body Type</label>
                <select
                  value={carBody}
                  onChange={(e) => setCarBody(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                >
                  <option value="SUV">SUV</option>
                  <option value="EV Crossover">EV Crossover</option>
                  <option value="Sedan">Sedan</option>
                  <option value="Hatchback">Hatchback</option>
                  <option value="MPV">MPV</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Powertrain</label>
                <select
                  value={carPowertrain}
                  onChange={(e) =>
                    setCarPowertrain(e.target.value as FuelPreference | 'Hybrid')
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                >
                  <option value="EV">EV</option>
                  <option value="Hybrid">Hybrid</option>
                  <option value="Petrol">Petrol</option>
                  <option value="Diesel">Diesel</option>
                  <option value="CNG">CNG</option>
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Expected Launch</label>
                <input
                  type="text"
                  value={carLaunch}
                  onChange={(e) => setCarLaunch(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-600 mb-1">Est. Price Range</label>
                <input
                  type="text"
                  value={carPrice}
                  onChange={(e) => setCarPrice(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200"
                />
              </div>
            </div>
            <div>
              <label className="block font-semibold text-slate-600 mb-1">Key Highlights</label>
              <textarea
                rows={3}
                value={carHighlights}
                onChange={(e) => setCarHighlights(e.target.value)}
                placeholder="Battery range, ADAS suite, panoramic sunroof, fast charging..."
                className="w-full px-3 py-2 rounded-lg border border-slate-200"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setUpcomingModalOpen(false)}
                className="px-3.5 py-2 rounded-lg border border-slate-200 font-semibold text-slate-600 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-[#0B5FFF] text-white font-semibold hover:bg-[#094ACC] cursor-pointer"
              >
                Save to Radar
              </button>
            </div>
          </form>
        </ModalShell>
      )}

      {leadModalOpen && <LeadFormModal onClose={() => setLeadModalOpen(false)} />}
    </div>
  );
};
