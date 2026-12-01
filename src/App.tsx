import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import Landing from './pages/Landing';
import Calculator from './pages/Calculator';
import HowItWorks from './pages/HowItWorks';
import Schedule from './pages/Schedule';
import GradeCalculator from './pages/GradeCalculator';
import SemesterCalculator from './pages/SemesterCalculator';

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Landing />} />
        <Route path="calculator" element={<Calculator />} />
        <Route path="semester" element={<SemesterCalculator />} />
        <Route path="grades" element={<GradeCalculator />} />
        <Route path="schedule" element={<Schedule />} />
        <Route path="how-it-works" element={<HowItWorks />} />
      </Route>
    </Routes>
  );
}
