import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { HomePage } from './pages/HomePage';
import { CreateRoomPage } from './pages/CreateRoomPage';
import { RankedPage } from './pages/RankedPage';
import { RoomPage } from './pages/RoomPage';
import { HowToPlayModal } from './components/layout/HowToPlayModal';
import { ChangelogModal } from './components/layout/ChangelogModal';
import { AuthModal } from './components/layout/AuthModal';

export function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/sala" element={<CreateRoomPage />} />
          <Route path="/sala/:code" element={<RoomPage />} />
          <Route path="/rank" element={<RankedPage />} />
        </Routes>
        <HowToPlayModal />
        <ChangelogModal />
        <AuthModal />
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
