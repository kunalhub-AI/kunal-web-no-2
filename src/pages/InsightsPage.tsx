import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Building2, Award, HelpCircle, ChevronDown, MessageCircle } from 'lucide-react';
import { Navbar } from '../components/home/Navbar';
import { INSIGHTS_ARTICLES, BUILDERS, AGENTS, FAQS } from '../data/marketplaceCatalog';
import { assetUrl } from '../lib/api';

export const InsightsPage: React.FC = () => {
  const [selectedArticle, setSelectedArticle] = useState(INSIGHTS_ARTICLES[0]);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    document.title = 'Real Estate Insights, Builders, Agents & FAQ | AURELIA';
  }, []);

  return (
    <div className="min-h-screen bg-[#070914] text-[#FAF6F0] pb-24">
      <Navbar />

      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 pt-28 sm:pt-32 space-y-16">
        {/* Insights Journal */}
        <section className="space-y-6">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.3em] text-[#E2C792]">
              <BookOpen className="w-3.5 h-3.5" /> AURELIA Journal &amp; Market Intelligence
            </span>
            <h1 className="font-serif-editorial text-4xl sm:text-5xl font-medium mt-1">
              Real Estate Insights, Builders &amp; Advisory Guides
            </h1>
          </div>

          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 space-y-3">
              {INSIGHTS_ARTICLES.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setSelectedArticle(art)}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex gap-3.5 ${
                    selectedArticle.id === art.id
                      ? 'bg-[#C9A96E]/12 border-[#C9A96E]/50'
                      : 'bg-[#101224] border-white/10 hover:border-white/25'
                  }`}
                >
                  <img src={assetUrl(art.image)} alt={art.title} className="w-20 h-20 rounded-xl object-cover shrink-0" />
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-wider text-[#E2C792]">{art.category} • {art.readTime}</p>
                    <p className="text-sm font-semibold text-white mt-1 line-clamp-2">{art.title}</p>
                  </div>
                </button>
              ))}
            </div>

            <article className="lg:col-span-7 dashboard-card rounded-3xl overflow-hidden">
              <img src={assetUrl(selectedArticle.image)} alt={selectedArticle.title} className="h-64 w-full object-cover" />
              <div className="p-7 space-y-4">
                <p className="text-xs uppercase tracking-widest text-[#E2C792]">
                  {selectedArticle.category} • {selectedArticle.date} • {selectedArticle.readTime}
                </p>
                <h2 className="font-serif-editorial text-3xl text-white">{selectedArticle.title}</h2>
                <p className="text-sm text-[#E8DFD1]/85 leading-relaxed">{selectedArticle.excerpt}</p>
                {selectedArticle.body.map((para) => (
                  <p key={para} className="text-sm text-white/70 leading-relaxed">{para}</p>
                ))}
                <Link to="/marketplace" className="btn-gold inline-block rounded-full px-6 py-2.5 text-xs font-semibold mt-2">
                  Explore Featured Properties →
                </Link>
              </div>
            </article>
          </div>
        </section>

        {/* Builder Profiles */}
        <section className="space-y-5">
          <h2 className="font-serif-editorial text-3xl text-white flex items-center gap-2.5">
            <Building2 className="w-5 h-5 text-[#C9A96E]" /> Verified Luxury Builder Profiles
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {BUILDERS.map((b) => (
              <div key={b.name} className="dashboard-card rounded-3xl overflow-hidden">
                <img src={assetUrl(b.image)} alt={b.name} className="h-44 w-full object-cover" />
                <div className="p-6 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="font-serif-editorial text-2xl text-white">{b.name}</h3>
                    <span className="font-mono-tech text-xs text-[#E2C792]">★ {b.rating}</span>
                  </div>
                  <p className="text-xs text-purple-300">{b.headquarters} • {b.delivered}</p>
                  <p className="text-xs text-white/65 leading-relaxed">{b.specialty}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Agent Profiles */}
        <section className="space-y-5">
          <h2 className="font-serif-editorial text-3xl text-white flex items-center gap-2.5">
            <Award className="w-5 h-5 text-purple-300" /> Verified Advisory &amp; Agent Profiles
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {AGENTS.map((a) => (
              <div key={a.email} className="dashboard-card rounded-3xl p-6 space-y-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600/40 to-[#C9A96E]/40 border border-[#C9A96E]/45 text-white font-serif-editorial text-lg font-bold flex items-center justify-center">
                    {a.avatar}
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-white">{a.name}</h3>
                    <p className="text-xs text-[#E2C792]">{a.role}</p>
                  </div>
                </div>
                <p className="text-xs text-white/65">{a.city}</p>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-white/10">
                  <span className="font-mono-tech text-white">{a.dealsClosed} Closed</span>
                  <a
                    href={`https://wa.me/${a.phone.replace(/[^\d]/g, '')}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> WhatsApp
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section className="dashboard-card rounded-3xl p-7 space-y-5">
          <h2 className="font-serif-editorial text-3xl text-white flex items-center gap-2.5">
            <HelpCircle className="w-5 h-5 text-[#C9A96E]" /> Frequently Asked Questions
          </h2>
          <div className="divide-y divide-white/[0.08]">
            {FAQS.map((item, idx) => (
              <div key={item.q} className="py-3.5">
                <button
                  type="button"
                  onClick={() => setOpenFaq((c) => (c === idx ? null : idx))}
                  className="w-full flex items-center justify-between text-left text-sm font-medium text-white hover:text-[#E2C792]"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 transition-transform ${openFaq === idx ? 'rotate-180 text-[#C9A96E]' : 'text-white/45'}`} />
                </button>
                {openFaq === idx && <p className="text-xs sm:text-sm text-white/65 mt-2.5 leading-relaxed">{item.a}</p>}
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
};
