
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Course from './components/Course.jsx';

const App = () => {
  return (
    <HashRouter>
      <Routes>
        <Route path="/course/:courseId" element={<Course />} />
        {/* Redirecting root to the example course ID */}
        <Route path="/" element={<Navigate to="/course/fde" replace />} />
      </Routes>
    </HashRouter>
  );
};

export default App;