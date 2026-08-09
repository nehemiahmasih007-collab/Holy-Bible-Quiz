import React, { useState, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { Analytics } from '@vercel/analytics/react';
import {
  AppScreen,
  CategoryId,
  Question,
  Category,
  FeatureFlag,
  AppConfig,
  AdminLog,
  QuizSettings,
  UserStats,
} from './models';
import { storageService } from './services/storageService';
import { databaseService } from './services/DatabaseService';
import { AndroidFrame } from './components/AndroidFrame';
import { SplashScreen } from './components/SplashScreen';
import { HomeScreen } from './components/HomeScreen';
import { QuizScreen } from './components/QuizScreen';
import { QuestionScreen } from './components/QuestionScreen';
import { ResultScreen } from './components/ResultScreen';
import { SettingsModal } from './components/SettingsModal';
import { FeedbackModal } from './components/FeedbackModal';
import { FuturePreviewModal } from './components/FuturePreviewModal';
import { LanguageSelectModal } from './components/LanguageSelectModal';
import { CategorySelectScreen } from './components/CategorySelectScreen';
import { QuestionCategoryScreen } from './components/QuestionCategoryScreen';
import { AdminLogin } from './admin/AdminLogin';
import { AdminDashboard } from './admin/AdminDashboard';
import { BottomNavigation } from './components/BottomNavigation';

export type DifficultyLevel = 'easy' | 'medium' | 'hard';

export interface UserLevelProgress {
  easyCompleted: boolean;
  mediumCompleted: boolean;
  hardCompleted: boolean;
}

const DEFAULT_SETTINGS: QuizSettings = {
  questionCount: 10,
  soundEnabled: true,
  darkMode: true,
  timerEnabled: false,
  timePerQuestion: 20,
  language: 'English',
};

const DEFAULT_STATS: UserStats = {
  totalQuizzesTaken: 0,
  totalQuestionsAnswered: 0,
  totalCorrectAnswers: 0,
  bestScorePercentage: 0,
  streakDays: 1,
  xpPoints: 0,
  bookmarkedQuestionIds: [],
};

const ACTIVE_QUIZ_SESSION_KEY = 'bible_quiz_active_session';
const LEVEL_PROGRESS_KEY = 'bible_quiz_level_progress_v2';

export default function App() {
  const [screen, setScreen] = useState<AppScreen>('splash');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('');
  const [currentLevel, setCurrentLevel] = useState<DifficultyLevel>('easy');
  
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState<boolean>(false);
  const [futureFeatureModal, setFutureFeatureModal] = useState<string | null>(null);
  const [showLangModal, setShowLangModal] = useState<boolean>(
    !localStorage.getItem('bible_quiz_selected_language') && !localStorage.getItem('i18nextLng')
  );

  // Dynamic DB Reactive State
  const [questionsList, setQuestionsList] = useState<Question[]>([]);
  const [categoriesList, setCategoriesList] = useState<Category[]>([]);
  const [featuresList, setFeaturesList] = useState<FeatureFlag[]>([]);
  const [appConfig, setAppConfig] = useState<AppConfig>({
    appName: 'Bible Quiz',
    appLogo: 'BookOpen',
    primaryColor: '#1e3a8a',
    secondaryColor: '#f59e0b',
    defaultDarkMode: true,
    animationsEnabled: true,
    soundEnabled: true,
    defaultLanguage: 'English',
  });
  const [adminLogs, setAdminLogs] = useState<AdminLog[]>([]);

  // Active Quiz State persistence
  const [quizQuestions, setQuizQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  const [quizStartTime, setQuizStartTime] = useState<number>(Date.now());
  const [quizTimeSpent, setQuizTimeSpent] = useState<number>(0);
  const [hasSavedSession, setHasSavedSession] = useState<boolean>(false);

  // Per-category level progress storage map
  const [levelProgress, setLevelProgress] = useState<Record<string, UserLevelProgress>>(() => {
    try {
      const saved = localStorage.getItem(LEVEL_PROGRESS_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  // Save Progress State
  useEffect(() => {
    localStorage.setItem(LEVEL_PROGRESS_KEY, JSON.stringify(levelProgress));
  }, [levelProgress]);

  // Load Database Data
  const loadDataFromDatabase = useCallback(async () => {
    try {
      const q = await storageService.getQuestionsAsync();
      const c = await storageService.getCategoriesAsync();
      const f = await storageService.getFeaturesAsync();
      const cfg = await storageService.getAppConfigAsync();
      const logs = storageService.getAdminLogs();

      setQuestionsList(q || []);
      setCategoriesList(c || []);
      setFeaturesList(f || []);
      if (cfg) setAppConfig(cfg);
      if (logs) setAdminLogs(logs);
    } catch (error) {
      console.error('Error loading data from database:', error);
    }
  }, []);

  useEffect(() => {
    loadDataFromDatabase();
    const unsubscribe = databaseService.subscribe(() => {
      loadDataFromDatabase();
    });
    return () => unsubscribe();
  }, [loadDataFromDatabase]);

  // Restore active quiz session on initial mount
  useEffect(() => {
    try {
      const savedSession = localStorage.getItem(ACTIVE_QUIZ_SESSION_KEY);
      if (savedSession) {
        const parsed = JSON.parse(savedSession);
        if (parsed && Array.isArray(parsed.quizQuestions) && parsed.quizQuestions.length > 0) {
          setQuizQuestions(parsed.quizQuestions);
          setCurrentQuestionIndex(parsed.currentQuestionIndex || 0);
          setUserAnswers(parsed.userAnswers || []);
          setQuizStartTime(parsed.quizStartTime || Date.now());
          setSelectedCategory(parsed.selectedCategory || '');
          setCurrentLevel(parsed.currentLevel || 'easy');
          setHasSavedSession(true);
        }
      }
    } catch (e) {
      console.warn('Error restoring session:', e);
    }
  }, []);

  // Save state continuously during active quiz
  useEffect(() => {
    if (screen === 'quiz' && quizQuestions.length > 0) {
      const session = {
        quizQuestions,
        currentQuestionIndex,
        userAnswers,
        quizStartTime,
        selectedCategory,
        currentLevel,
      };
      localStorage.setItem(ACTIVE_QUIZ_SESSION_KEY, JSON.stringify(session));
      setHasSavedSession(true);
    }
  }, [screen, quizQuestions, currentQuestionIndex, userAnswers, quizStartTime, selectedCategory, currentLevel]);

  // Clear Active Quiz Session
  const clearQuizSession = () => {
    localStorage.removeItem(ACTIVE_QUIZ_SESSION_KEY);
    setHasSavedSession(false);
  };

  // Resume In-Progress Quiz
  const handleResumeQuiz = () => {
    if (quizQuestions.length > 0) {
      setScreen('quiz');
    }
  };

  // Settings & Stats
  const [settings, setSettings] = useState<QuizSettings>(() => {
    try {
      const saved = localStorage.getItem('bible_quiz_settings');
      const savedLang = localStorage.getItem('i18nextLng') || localStorage.getItem('appLanguage');
      const mappedLang = String(savedLang) === 'ur' ? 'Urdu' : 'English';

      return saved
        ? { ...DEFAULT_SETTINGS, language: mappedLang, ...JSON.parse(saved) }
        : { ...DEFAULT_SETTINGS, language: mappedLang };
    } catch {
      return DEFAULT_SETTINGS;
    }
  });

  const [stats, setStats] = useState<UserStats>(() => {
    try {
      const saved = localStorage.getItem('bible_quiz_stats');
      return saved ? { ...DEFAULT_STATS, ...JSON.parse(saved) } : DEFAULT_STATS;
    } catch {
      return DEFAULT_STATS;
    }
  });

  const { i18n } = useTranslation();

  useEffect(() => {
    if (settings.language) {
      const langCode = settings.language === 'Urdu' ? 'ur' : 'en';
      if (i18n.language !== langCode) {
        i18n.changeLanguage(langCode);
      }
      document.dir = langCode === 'ur' ? 'rtl' : 'ltr';
      document.documentElement.lang = langCode;
    }
  }, [settings.language, i18n]);

  useEffect(() => {
    try {
      localStorage.setItem('bible_quiz_settings', JSON.stringify(settings));
    } catch (err) {
      console.warn('LocalStorage save failed:', err);
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem('bible_quiz_stats', JSON.stringify(stats));
    } catch (err) {
      console.warn('LocalStorage save failed:', err);
    }
  }, [stats]);

  useEffect(() => {
    if (settings.darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [settings.darkMode]);

  const handleUpdateSettings = (newSettings: Partial<QuizSettings>) => {
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const handleResetStats = () => {
    setStats(DEFAULT_STATS);
    setLevelProgress({});
    localStorage.removeItem('bible_quiz_stats');
    localStorage.removeItem(LEVEL_PROGRESS_KEY);
    clearQuizSession();
  };

  // Fixed Prepare questions logic (Preserves empty array for empty books)
  const prepareQuestions = async (
    overrideCategory?: CategoryId, 
    level: DifficultyLevel = 'easy',
    bookFilter?: string
  ) => {
    let pool = questionsList;
    if (pool.length === 0) {
      pool = await storageService.getQuestionsAsync();
    }

    if (bookFilter) {
      // Direct exact match for book category
      const bookFiltered = pool.filter((q) => q.category?.toLowerCase() === bookFilter.toLowerCase());
      return bookFiltered; // Returns empty array if book has 0 questions
    }

    const currentLang = i18n.language || 'en';
    const langFiltered = pool.filter((q) => q.language === currentLang);
    pool = langFiltered.length > 0 ? langFiltered : pool.filter((q) => q.language === 'en' || !q.language);

    const catToUse = overrideCategory !== undefined ? overrideCategory : selectedCategory;
    if (catToUse && catToUse !== 'all') {
      const filtered = pool.filter((q) => q.category === catToUse);
      if (filtered.length > 0) pool = filtered;
    }

    const levelFiltered = pool.filter(
      (q: any) => !q.difficulty || q.difficulty.toLowerCase() === level.toLowerCase()
    );
    if (levelFiltered.length > 0) pool = levelFiltered;

    const shuffled = [...pool].sort(() => Math.random() - 0.5);
    const count = (settings as any).questionCount || (settings as any).questionsPerQuiz || 10;
    return shuffled.slice(0, Math.min(count, shuffled.length));
  };

  // Start Level-based Quiz
  const handleStartLevelQuiz = async (catId: CategoryId, level: DifficultyLevel) => {
    const catProgress = levelProgress[catId] || { easyCompleted: false, mediumCompleted: false, hardCompleted: false };

    if (level === 'medium' && !catProgress.easyCompleted) {
      alert('Pehle Easy level ke saare sawal hal karein tabhi Medium level unlock hoga!');
      return;
    }
    if (level === 'hard' && !catProgress.mediumCompleted) {
      alert('Pehle Medium level ke saare sawal hal karein tabhi Hard level unlock hoga!');
      return;
    }

    setSelectedCategory(catId);
    setCurrentLevel(level);

    const selectedQuestions = await prepareQuestions(catId, level);
    setQuizQuestions(selectedQuestions);
    setCurrentQuestionIndex(0);
    setUserAnswers(new Array(selectedQuestions.length).fill(null));
    setQuizStartTime(Date.now());
    setScreen('quiz');
  };

  const handleStartQuiz = async () => {
    const catToUse = selectedCategory || categoriesList[0]?.id || 'all';
    const catProgress = levelProgress[catToUse] || { easyCompleted: false, mediumCompleted: false, hardCompleted: false };
    const levelToStart = catProgress.easyCompleted ? (catProgress.mediumCompleted ? 'hard' : 'medium') : 'easy';
    await handleStartLevelQuiz(catToUse, levelToStart);
  };

  // Fixed Book Select Handler (Now Switches Screen Properly)
  const handleStartQuestionModeForBook = async (bookName: string) => {
    const selectedQuestions = await prepareQuestions(undefined, 'easy', bookName);
    setQuizQuestions(selectedQuestions);
    setCurrentQuestionIndex(0);
    setUserAnswers(new Array(selectedQuestions.length).fill(null));
    setQuizStartTime(Date.now());
    setScreen('question_screen'); // Switches to QuestionScreen view
  };

  const handleSelectOption = (questionIndex: number, optionIndex: number) => {
    setUserAnswers((prev) => {
      const updated = [...prev];
      updated[questionIndex] = optionIndex;
      return updated;
    });
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < quizQuestions.length - 1) {
      setCurrentQuestionIndex((prev) => prev + 1);
    }
  };

  const handlePrevQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex((prev) => prev - 1);
    }
  };

  const handleSubmitQuiz = async () => {
    let correct = 0;
    quizQuestions.forEach((q, idx) => {
      if (userAnswers[idx] === q.correctOptionIndex) {
        correct++;
      }
    });

    const total = quizQuestions.length;
    const scorePct = total > 0 ? Math.round((correct / total) * 100) : 0;
    const earnedXp = correct * 10 + (scorePct >= 80 ? 50 : 0);
    const elapsedSeconds = Math.max(1, Math.round((Date.now() - quizStartTime) / 1000));
    setQuizTimeSpent(elapsedSeconds);

    setLevelProgress((prev) => {
      const catKey = selectedCategory || 'all';
      const currentCatProg = prev[catKey] || { easyCompleted: false, mediumCompleted: false, hardCompleted: false };

      let updated = { ...currentCatProg };
      if (currentLevel === 'easy') updated.easyCompleted = true;
      if (currentLevel === 'medium') updated.mediumCompleted = true;
      if (currentLevel === 'hard') updated.hardCompleted = true;

      return { ...prev, [catKey]: updated };
    });

    setStats((prev) => ({
      ...prev,
      totalQuizzesTaken: prev.totalQuizzesTaken + 1,
      totalQuestionsAnswered: prev.totalQuestionsAnswered + total,
      totalCorrectAnswers: prev.totalCorrectAnswers + correct,
      bestScorePercentage: Math.max(prev.bestScorePercentage, scorePct),
      xpPoints: prev.xpPoints + earnedXp,
      streakDays: Math.max(1, prev.streakDays),
    }));

    await databaseService.addQuizHistory({
      category: selectedCategory,
      totalQuestions: total,
      correctAnswers: correct,
      scorePercentage: scorePct,
      timeSpentSeconds: elapsedSeconds,
      timestamp: Date.now(),
    });

    clearQuizSession();
    setScreen('result');
  };

  const handleExitQuiz = () => {
    setScreen('home');
  };

  const handleToggleBookmark = async (id: string) => {
    setStats((prev) => {
      const exists = prev.bookmarkedQuestionIds.includes(id);
      const updated = exists
        ? prev.bookmarkedQuestionIds.filter((item) => item !== id)
        : [...prev.bookmarkedQuestionIds, id];
      return { ...prev, bookmarkedQuestionIds: updated };
    });

    const isBookmarked = await databaseService.isBookmarked(id);
    if (isBookmarked) {
      await databaseService.removeBookmark(id);
    } else {
      await databaseService.addBookmark(id);
    }
  };

  const isUserScreen = ['home', 'quiz', 'question', 'question_screen', 'result', 'categories'].includes(screen);

  return (
    <AndroidFrame
      settings={settings}
      onUpdateSettings={handleUpdateSettings}
      onOpenSettings={() => setIsSettingsOpen(true)}
    >
      <div className={`flex-1 flex flex-col h-full overflow-hidden ${isUserScreen ? 'pb-16' : ''}`}>
        <AnimatePresence mode="wait">
          {screen === 'splash' && (
            <SplashScreen key="splash" onComplete={() => setScreen('home')} />
          )}

          {screen === 'home' && (
            <HomeScreen
              key="home"
              stats={stats}
              categories={categoriesList}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onStartQuiz={handleStartQuiz}
              hasSavedSession={hasSavedSession}
              onResumeQuiz={handleResumeQuiz}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onOpenFeedback={() => setIsFeedbackOpen(true)}
              onOpenAdmin={() => setScreen('admin_login')}
              onOpenFutureFeature={(featureName) => {
                if (featureName === 'question' || featureName === 'Question Screen') {
                  setScreen('question');
                } else {
                  setFutureFeatureModal(featureName);
                }
              }}
            />
          )}

          {screen === 'categories' && (
            <CategorySelectScreen
              key="categories"
              categories={categoriesList}
              levelProgress={levelProgress}
              activeCategorySession={
                hasSavedSession
                  ? { categoryId: selectedCategory, level: currentLevel, questionIndex: currentQuestionIndex }
                  : null
              }
              onSelectCategoryAndLevel={handleStartLevelQuiz}
              onResumeCategoryQuiz={handleResumeQuiz}
            />
          )}

          {screen === 'quiz' && (
            <QuizScreen
              key="quiz"
              questions={quizQuestions}
              currentQuestionIndex={currentQuestionIndex}
              userAnswers={userAnswers}
              onSelectOption={handleSelectOption}
              onNextQuestion={handleNextQuestion}
              onPrevQuestion={handlePrevQuestion}
              onSubmitQuiz={handleSubmitQuiz}
              onExitQuiz={handleExitQuiz}
              settings={settings}
              bookmarkedIds={stats.bookmarkedQuestionIds}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {screen === 'question' && (
            <QuestionCategoryScreen
              key="question_categories"
              categories={categoriesList}
              onSelectBookQuestion={handleStartQuestionModeForBook}
            />
          )}

          {screen === 'question_screen' && (
            <QuestionScreen
              key="question_screen"
              questions={quizQuestions}
              currentQuestionIndex={currentQuestionIndex}
              onNextQuestion={handleNextQuestion}
              onPrevQuestion={handlePrevQuestion}
              onSubmitQuiz={handleSubmitQuiz}
              onExitQuiz={() => setScreen('question')}
              settings={settings}
              bookmarkedIds={stats.bookmarkedQuestionIds}
              onToggleBookmark={handleToggleBookmark}
            />
          )}

          {screen === 'result' && (
            <ResultScreen
              key="result"
              questions={quizQuestions}
              userAnswers={userAnswers}
              timeSpentSeconds={quizTimeSpent}
              onRestartQuiz={handleStartQuiz}
              onGoHome={() => setScreen('home')}
              settings={settings}
            />
          )}

          {screen === 'admin_login' && (
            <AdminLogin
              key="admin_login"
              onLoginSuccess={() => setScreen('admin_dashboard')}
              onBackToApp={() => setScreen('home')}
            />
          )}

          {screen === 'admin_dashboard' && (
            <AdminDashboard
              key="admin_dashboard"
              questions={questionsList}
              categories={categoriesList}
              features={featuresList}
              appConfig={appConfig}
              logs={adminLogs}
              onLogout={() => setScreen('admin_login')}
              onBackToApp={() => setScreen('home')}
              onRefreshData={loadDataFromDatabase}
              onPreviewFeature={(title, _desc) => setFutureFeatureModal(title)}
            />
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Navigation */}
      {isUserScreen && (
        <BottomNavigation
          currentScreen={screen === 'categories' ? 'quiz' : screen === 'question_screen' ? 'question' : screen}
          onNavigate={(targetScreen) => {
            if (targetScreen === 'question') {
              setScreen('question');
            } else if (targetScreen === 'quiz') {
              setScreen('categories');
            } else {
              setScreen(targetScreen);
            }
          }}
        />
      )}

      {/* Modals */}
      <AnimatePresence>
        {showLangModal && (
          <LanguageSelectModal
            onSelectLanguage={(lang) => {
              const langStr = String(lang);
              const langCode = langStr === 'Urdu' || langStr === 'ur' ? 'ur' : 'en';
              const langName = langCode === 'ur' ? 'Urdu' : 'English';

              i18n.changeLanguage(langCode);
              handleUpdateSettings({ language: langName });
              localStorage.setItem('i18nextLng', langCode);
              localStorage.setItem('bible_quiz_selected_language', langName);
              setShowLangModal(false);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isSettingsOpen && (
          <SettingsModal
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            onClose={() => setIsSettingsOpen(false)}
            onResetStats={handleResetStats}
            onOpenFeedback={() => {
              setIsSettingsOpen(false);
              setIsFeedbackOpen(true);
            }}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isFeedbackOpen && (
          <FeedbackModal
            settings={settings}
            onClose={() => setIsFeedbackOpen(false)}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {futureFeatureModal && (
          <FuturePreviewModal
            featureTitle={futureFeatureModal}
            onClose={() => setFutureFeatureModal(null)}
          />
        )}
      </AnimatePresence>

      <Analytics />
    </AndroidFrame>
  );
}