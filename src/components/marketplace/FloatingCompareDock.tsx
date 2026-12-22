import React from 'react';
import { Link } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { Scale, ArrowRight, X } from 'lucide-react';
import { useMarketplace } from '../../context/MarketplaceContext';

export const FloatingCompareDock: React.FC = () => {
  const { compareIds, clearCompare } = useMarketplace();

  return (
    <AnimatePresence>
      {compareIds.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          className="fixed bottom-5 left-5 z-[85] glass-dark rounded-2xl px-4 py-3 border border-purple-400/40 shadow-2xl flex items-center gap-3.5"
        >
          <div className="w-9 h-9 rounded-xl bg-purple-600/25 border border-purple-400/35 text-purple-200 flex items-center justify-center">
            <Scale className="w-4 h-4" />
          </div>
          <div>
            <p className="text-xs font-semibold text-white">
              {compareIds.length} {compareIds.length === 1 ? 'Property' : 'Properties'} to Compare
            </p>
            <p className="text-[10px] text-white/55">Up to 4 side-by-side specs</p>
          </div>
          <Link
            to="/compare"
            className="btn-amethyst rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <span>Compare</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={clearCompare}
            aria-label="Clear comparison"
            className="p-1.5 rounded-lg text-white/45 hover:text-white hover:bg-white/10"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
