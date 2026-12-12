import React from 'react';
import { BrowserRouter, Routes, Route, Navigate, Link } from 'react-router-dom';
import { GameProvider } from './lib/gameContext';
import { AuthProvider, useAuth } from './lib/authContext';
import { Layout } from './components/Layout';
import { Landing } from './pages/Landing';
import { ColorSelection } from './pages/ColorSelection';
import { GameRoom } from './pages/GameRoom';
import { GamesRoom } from './pages/GamesRoom';
import { Shop } from './pages/Shop';
import { Account } from './pages/Account';
import { isSupabaseConfigured, supabaseConfigError } from './lib/supabase';
import { LanguageProvider } from './lib/language';

const RoomAuthGate: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const hasAccount = Boolean(user && !user.is_anonymous);
  if (loading || !hasAccount) return <main className="mx-auto max-w-xl p-10 text-center text-[#eddec8]"><h1 className="font-serif text-3xl">{loading ? 'Checking your account…' : 'An account is required to play'}</h1><p role="status" className="mt-3 text-sm leading-6 text-[#c5b29d]">{!isSupabaseConfigured ? supabaseConfigError : 'Create an email account or sign in with Google before joining a table.'}</p><Link className="mt-5 inline-block text-[#e0ae74]" to="/account">Account options</Link></main>;
  return <>{children}</>;
};

function App() {
  return (
    <AuthProvider>
      <GameProvider>
        <LanguageProvider>
        <BrowserRouter>
          <Layout>
            <Routes>
              <Route path="/" element={<Landing />} />
              <Route path="/account" element={<Account />} />
              <Route path="/shop" element={<Shop />} />
              <Route path="/room/:roomId/color" element={<RoomAuthGate><ColorSelection /></RoomAuthGate>} />
              <Route path="/room/:roomId/play" element={<RoomAuthGate><GameRoom /></RoomAuthGate>} />
              <Route path="/room/:roomId/:game" element={<RoomAuthGate><GamesRoom /></RoomAuthGate>} />
              <Route path="/solo/chess" element={<RoomAuthGate><GameRoom /></RoomAuthGate>} />
              <Route path="/solo/:game" element={<RoomAuthGate><GamesRoom /></RoomAuthGate>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </Layout>
        </BrowserRouter>
        </LanguageProvider>
      </GameProvider>
    </AuthProvider>
  );
}

export default App;
