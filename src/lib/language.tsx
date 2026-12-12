import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type Language = 'en' | 'fr' | 'ar-tn';
const messages: Record<Language, Record<string, string>> = {
  en: { games: 'Games', shop: 'Shop', account: 'Account', play: 'Play', computer: 'Play computer', practice: 'Practice · no points', easy: 'Easy', medium: 'Medium', hard: 'Hard', yourTurn: 'Your turn', botTurn: 'Computer thinking…' },
  fr: { games: 'Jeux', shop: 'Boutique', account: 'Compte', play: 'Jouer', computer: 'Jouer contre l’ordinateur', practice: 'Entraînement · sans points', easy: 'Facile', medium: 'Moyen', hard: 'Difficile', yourTurn: 'À vous de jouer', botTurn: 'L’ordinateur réfléchit…' },
  'ar-tn': { games: 'الألعاب', shop: 'المتجر', account: 'الحساب', play: 'العب', computer: 'العب ضد الكمبيوتر', practice: 'تدريب · بلا نقاط', easy: 'ساهل', medium: 'متوسط', hard: 'صعيب', yourTurn: 'دورك', botTurn: 'الكمبيوتر يفكّر…' },
};
const Context = createContext<{ language: Language; setLanguage: (language: Language) => void; t: (key: string) => string } | null>(null);
export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>(() => (localStorage.getItem('torcheg-language') as Language) || 'en');
  useEffect(() => { localStorage.setItem('torcheg-language', language); document.documentElement.lang = language; document.documentElement.dir = language === 'ar-tn' ? 'rtl' : 'ltr'; }, [language]);
  const value = useMemo(() => ({ language, setLanguage, t: (key: string) => messages[language][key] || messages.en[key] || key }), [language]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
};
export const useLanguage = () => { const context = useContext(Context); if (!context) throw new Error('useLanguage requires LanguageProvider'); return context; };
