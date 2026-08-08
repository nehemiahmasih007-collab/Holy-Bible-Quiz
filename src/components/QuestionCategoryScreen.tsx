import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Category } from '../models';

interface Props {
  categories?: Category[];
  onSelectBookQuestion: (bookName: string) => void;
}

export const QuestionCategoryScreen: React.FC<Props> = ({ onSelectBookQuestion }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'oldTestament' | 'newTestament'>('oldTestament');

  const oldTestamentBooks = [
    'Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy',
    'Joshua', 'Judges', 'Ruth', '1 Samuel', '2 Samuel',
    'Psalms', 'Proverbs', 'Isaiah', 'Jeremiah', 'Daniel'
  ];

  const newTestamentBooks = [
    'Matthew', 'Mark', 'Luke', 'John', 'Acts',
    'Romans', '1 Corinthians', '2 Corinthians', 'Galatians',
    'Ephesians', 'Philippians', 'Revelation'
  ];

  const currentBooks = activeTab === 'oldTestament' ? oldTestamentBooks : newTestamentBooks;

  return (
    <div className="flex-1 p-4 overflow-y-auto bg-slate-50 dark:bg-slate-900 text-slate-800 dark:text-white">
      {/* Page Title */}
      <h2 className="text-2xl font-bold mb-5 text-center font-serif tracking-tight">
        {t('categories.select_testament_book', 'Select Testament & Book')}
      </h2>

      {/* Testament Tabs Switcher */}
      <div className="flex bg-slate-200 dark:bg-slate-800 rounded-xl p-1 mb-6 shadow-inner">
        <button
          onClick={() => setActiveTab('oldTestament')}
          className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-200 ${
            activeTab === 'oldTestament'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('QuestionCategoryScreen.old_testament', 'Old Testament')}
        </button>
        <button
          onClick={() => setActiveTab('newTestament')}
          className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all duration-200 ${
            activeTab === 'newTestament'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          {t('QuestionCategoryScreen.new_testament', 'New Testament')}
        </button>
      </div>

      {/* Clean Centered Books Grid */}
      <div className="grid grid-cols-2 gap-3">
        {currentBooks.map((book) => (
          <button
            key={book}
            onClick={() => onSelectBookQuestion(book)}
            className="p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700/80 shadow-xs hover:border-blue-500 dark:hover:border-blue-500 hover:shadow-md transition duration-150 flex items-center justify-center text-center cursor-pointer active:scale-98"
          >
            <span className="text-base font-bold text-slate-800 dark:text-slate-100">
              {t(`books.${book}`, book)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};