import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { GameProvider } from './lib/gameContext';
import { AuthProvider, useAuth } from './lib/authContext';
import { Layout } from './components/Layout';
import { Landing } from './pages/Landing';
import { ColorSelection } from './pages/ColorSelection';
import { GameRoom } from './pages/GameRoom';
import { GamesRoom } from './pages/GamesRoom';
import { LudoRoom } from './pages/LudoRoom';
import { Shop } from './pages/Shop';
import { Account } from './pages/Account';
import { Settings } from './pages/Settings';
import { ThemeProvider } from './lib/theme';
import { isSupabaseConfigured, supabaseConfigError } from './lib/supabase';
import { LanguageProvider, useLanguage } from './lib/language';
import { FriendsPresenceProvider } from './lib/friendsContext';
import { Friends } from './pages/Friends';

const RoomAuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const { t } = useLanguage();
  const hasAccount = Boolean(user && !user.is_anonymous);
  if (loading || !hasAccount) return <main className="mx-auto max-w-xl p-10 text-center text-[#eddec8]"><h1 className="font-serif text-3xl">{loading ? t('checkingAccount') : t('authRequired')}</h1><p role="status" className="mt-3 text-sm leading-6 text-[#c5b29d]">{!isSupabaseConfigured ? supabaseConfigError : t('authHelp')}</p><Link className="mt-5 inline-block text-[#e0ae74]" to="/account">{t('accountOptions')}</Link></main>;
  return <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <GameProvider>
        <ThemeProvider><LanguageProvider>
        <BrowserRouter>
          <FriendsPresenceProvider><Layout>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/account" element={<Account />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/friends" element={<RoomAuthGate><Friends /></RoomAuthGate>} />
              <Route path="/room/:roomId/color" element={<RoomAuthGate><ColorSelection /></RoomAuthGate>} />
              <Route path="/room/:roomId/play" element={<RoomAuthGate><GameRoom /></RoomAuthGate>} />
              <Route path="/room/:roomId/ludo" element={<RoomAuthGate><LudoRoom /></RoomAuthGate>} />
              <Route path="/room/:roomId/:game" element={<RoomAuthGate><GamesRoom /></RoomAuthGate>} />
              <Route path="/solo/chess" element={<RoomAuthGate><GameRoom /></RoomAuthGate>} />
              <Route path="/solo/ludo" element={<RoomAuthGate><LudoRoom /></RoomAuthGate>} />
              <Route path="/solo/:game" element={<RoomAuthGate><GamesRoom /></RoomAuthGate>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout></FriendsPresenceProvider>
        </BrowserRouter>
        </LanguageProvider></ThemeProvider>
      </GameProvider>
    </AuthProvider>
  );
}

export default App;
