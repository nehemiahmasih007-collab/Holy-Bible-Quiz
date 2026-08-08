import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';

// Free MyMemory Translation API
const translateText = async (text: string, targetLang: string): Promise<string> => {
  if (!text || targetLang === 'en') return text;
  try {
    const response = await fetch(
      `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=en|${targetLang}`
    );
    const data = await response.json();
    return data.responseData?.translatedText || text;
  } catch (error) {
    console.error('Translation error:', error);
    return text;
  }
};

export const useAutoTranslate = (text: string) => {
  const { i18n } = useTranslation();
  const currentLang = i18n.language || 'en';
  
  const [translatedText, setTranslatedText] = useState<string>(text);
  const [loading, setLoading] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;

    if (text && currentLang !== 'en') {
      setLoading(true);
      translateText(text, currentLang).then((res) => {
        if (isMounted) {
          setTranslatedText(res);
          setLoading(false);
        }
      });
    } else {
      setTranslatedText(text);
      setLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [text, currentLang]);

  return { translatedText, loading, currentLang };
};