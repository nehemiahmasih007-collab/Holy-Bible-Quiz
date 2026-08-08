import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { motion, AnimatePresence } from 'framer-motion';
import { Category, CategoryId } from '../models';
import { DifficultyLevel, UserLevelProgress } from '../App';
import { 
  BookOpen, 
  Scroll, 
  Cross, 
  Sparkles, 
  Flame, 
  Mail, 
  Sun, 
  Play, 
  Lock, 
  CheckCircle, 
  ChevronDown 
} from 'lucide-react';

export interface CategorySelectScreenProps {
  categories: Category[];
  levelProgress: Record<string, UserLevelProgress>; // Per-category progress tracking
  activeCategorySession?: { categoryId: CategoryId; level: DifficultyLevel; questionIndex: number } | null;
  onSelectCategoryAndLevel: (catId: CategoryId, level: DifficultyLevel) => void;
  onResumeCategoryQuiz: () => void;
}

export const CategorySelectScreen: React.FC<CategorySelectScreenProps> = ({
  categories,
  levelProgress,
  activeCategorySession,
  onSelectCategoryAndLevel,
  onResumeCategoryQuiz,
}) => {
  const { t } = useTranslation();
  
  // Track currently expanded category (default to active saved category or first category)
  const [expandedCatId, setExpandedCatId] = useState<CategoryId | null>(
    activeCategorySession?.categoryId || categories[0]?.id || null
  );

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'BookOpen': return <BookOpen className="w-6 h-6 text-amber-500" />;
      case 'Scroll': return <Scroll className="w-6 h-6 text-amber-500" />;
      case 'Cross': return <Cross className="w-6 h-6 text-blue-500" />;
      case 'Sparkles': return <Sparkles className="w-6 h-6 text-amber-400" />;
      case 'Flame': return <Flame className="w-6 h-6 text-orange-500" />;
      case 'Mail': return <Mail className="w-6 h-6 text-indigo-500" />;
      case 'Sun': return <Sun className="w-6 h-6 text-emerald-500" />;
      default: return <BookOpen className="w-6 h-6 text-blue-500" />;
    }
  };

  const handleCategoryClick = (catId: CategoryId) => {
    setExpandedCatId((prev) => (prev === catId ? null : catId));
  };

  return (
    <div className="flex-1 flex flex-col p-4 sm:p-5 gap-4 overflow-y-auto bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-slate-100">
      <div className="text-center my-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-white">
          {t('home.select_category', 'Select Quiz Category')}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
          Select a category to view and unlock levels (Easy → Medium → Hard)
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {categories.map((cat) => {
          const isExpanded = expandedCatId === cat.id;
          
          // Fetch per-category level completion state
          const catProgress = levelProgress[cat.id] || {
            easyCompleted: false,
            mediumCompleted: false,
            hardCompleted: false,
          };

          const isSavedInThisCat = activeCategorySession?.categoryId === cat.id;

          const levels: { id: DifficultyLevel; name: string; isUnlocked: boolean; isCompleted: boolean }[] = [
            {
              id: 'easy',
              name: 'Easy Level',
              isUnlocked: true,
              isCompleted: catProgress.easyCompleted,
            },
            {
              id: 'medium',
              name: 'Medium Level',
              isUnlocked: catProgress.easyCompleted,
              isCompleted: catProgress.mediumCompleted,
            },
            {
              id: 'hard',
              name: 'Hard Level',
              isUnlocked: catProgress.mediumCompleted,
              isCompleted: catProgress.hardCompleted,
            },
          ];

          return (
            <div
              key={cat.id}
              className="rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/80 shadow-sm overflow-hidden transition-all"
            >
              {/* Category Header Card */}
              <button
                onClick={() => handleCategoryClick(cat.id)}
                className="w-full p-4 flex items-center justify-between text-left cursor-pointer active:scale-98"
              >
                <div className="flex items-center gap-3">
                  <div className="p-3 rounded-xl bg-slate-100 dark:bg-slate-700/60">
                    {getCategoryIcon(cat.iconName)}
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                      {t(`categories.${cat.id}`, { defaultValue: cat.name })}
                      {isSavedInThisCat && (
                        <span className="text-[10px] bg-amber-500 text-white font-semibold px-2 py-0.5 rounded-full">
                          Paused Here
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {t(`category_desc.${cat.id}`, { defaultValue: cat.description })}
                    </p>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-700/50 text-slate-500">
                  <ChevronDown className={`w-5 h-5 transition-transform duration-200 ${isExpanded ? 'rotate-180' : ''}`} />
                </div>
              </button>

              {/* Collapsible Levels Section */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="px-4 pb-4 space-y-2 border-t border-slate-100 dark:border-slate-700/50 pt-3 bg-slate-50/50 dark:bg-slate-800/50"
                  >
                    {/* Resume In-Progress Level Button if active session exists in this category */}
                    {isSavedInThisCat && (
                      <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between mb-3">
                        <div>
                          <p className="text-xs font-bold text-amber-600 dark:text-amber-400">
                            Resume Unfinished Quiz
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            Level: <span className="capitalize font-semibold">{activeCategorySession.level}</span> (Question {activeCategorySession.questionIndex + 1})
                          </p>
                        </div>
                        <button
                          onClick={onResumeCategoryQuiz}
                          className="px-3 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-lg shadow hover:bg-amber-600 flex items-center gap-1"
                        >
                          <Play className="w-3.5 h-3.5 fill-white" /> Continue
                        </button>
                      </div>
                    )}

                    {/* Level List */}
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Difficulty Levels
                    </p>

                    {levels.map((lvl) => {
                      const isCurrentActiveLevel = isSavedInThisCat && activeCategorySession.level === lvl.id;

                      return (
                        <div
                          key={lvl.id}
                          onClick={() => {
                            if (lvl.isUnlocked) {
                              onSelectCategoryAndLevel(cat.id, lvl.id);
                            } else {
                              alert(`Pehle ${lvl.id === 'medium' ? 'Easy' : 'Medium'} level ke sare MCQs hal karein!`);
                            }
                          }}
                          className={`p-3 rounded-xl border flex items-center justify-between transition-all ${
                            !lvl.isUnlocked
                              ? 'bg-slate-200/40 dark:bg-slate-800/40 border-slate-300 dark:border-slate-700 opacity-60 cursor-not-allowed'
                              : isCurrentActiveLevel
                              ? 'bg-amber-50 dark:bg-amber-950/20 border-amber-400 shadow-sm cursor-pointer'
                              : lvl.isCompleted
                              ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 dark:border-emerald-800 cursor-pointer'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 hover:border-blue-500 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-white text-xs ${
                                !lvl.isUnlocked
                                  ? 'bg-slate-400'
                                  : lvl.isCompleted
                                  ? 'bg-emerald-500'
                                  : 'bg-amber-500'
                              }`}
                            >
                              {!lvl.isUnlocked ? (
                                <Lock className="w-4 h-4 text-slate-100" />
                              ) : lvl.isCompleted ? (
                                <CheckCircle className="w-4 h-4 text-white" />
                              ) : (
                                <Play className="w-4 h-4 text-white fill-current ml-0.5" />
                              )}
                            </div>
                            <div>
                              <h4 className="text-xs font-bold text-slate-900 dark:text-white">
                                {lvl.name}
                              </h4>
                              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                                {!lvl.isUnlocked
                                  ? 'Locked 🔒 - Complete previous level'
                                  : lvl.isCompleted
                                  ? 'Completed - Tap to replay'
                                  : 'Unlocked - Tap to start'}
                              </p>
                            </div>
                          </div>

                          {lvl.isUnlocked && (
                            <div className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300">
                              <Play className="w-3.5 h-3.5 fill-current" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
};