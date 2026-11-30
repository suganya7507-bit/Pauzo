import React from 'react';
import { PauzoProvider, usePauzo } from './context/PauzoContext';
import { GetStarted } from './pages/GetStarted';
import { Language } from './pages/Language';
import { Home } from './pages/Home';
import { Payment } from './pages/Payment';
import { MessageCall } from './pages/MessageCall';
import { Forms } from './pages/Forms';
import { Safety } from './pages/Safety';
import { Help } from './pages/Help';
import { History } from './pages/History';
import { Settings } from './pages/Settings';

const PageRouter: React.FC = () => {
  const { currentPage } = usePauzo();

  switch (currentPage) {
    case 'getStarted':
      return <GetStarted />;
    case 'language':
      return <Language />;
    case 'home':
      return <Home />;
    case 'payments':
      return <Payment />;
    case 'messageCall':
      return <MessageCall />;
    case 'forms':
      return <Forms />;
    case 'safety':
      return <Safety />;
    case 'help':
      return <Help />;
    case 'history':
      return <History />;
    case 'settings':
      return <Settings />;
    default:
      return <Home />;
  }
};

export default function App() {
  return (
    <PauzoProvider>
      <PageRouter />
    </PauzoProvider>
  );
}
