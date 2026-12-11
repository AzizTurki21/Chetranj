import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { GameProvider } from './lib/gameContext';
import { Layout } from './components/Layout';
import { Landing } from './pages/Landing';
import { ColorSelection } from './pages/ColorSelection';
import { GameRoom } from './pages/GameRoom';
import { GamesRoom } from './pages/GamesRoom';
import { Shop } from './pages/Shop';

function App() {
  return (
    <GameProvider>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/room/:roomId/color" element={<ColorSelection />} />
            <Route path="/room/:roomId/play" element={<GameRoom />} />
            <Route path="/room/:roomId/:game" element={<GamesRoom />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </GameProvider>
  );
}

export default App;
