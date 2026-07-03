import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Home from './components/Home';
import WatchLogs from './pages/WatchLogs';

function App() {
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path='/' element={<Home />} />
        <Route path='/watch-logs' element={<WatchLogs />} />
      </Routes>
    </Router>
  );
}

export default App;
