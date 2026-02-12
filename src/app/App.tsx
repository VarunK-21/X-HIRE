import { useState } from 'react';
import { NavigationBar } from '@/app/components/NavigationBar';
import { Home } from '@/app/components/Home';
import { Dashboard } from '@/app/components/Dashboard';
import { Shortlisted } from '@/app/components/Shortlisted';
import { Compare } from '@/app/components/Compare';
import { Methodology } from '@/app/components/Methodology';
import { About } from '@/app/components/About';
import { Toaster } from '@/app/components/ui/sonner';

export default function App() {
  const [currentPage, setCurrentPage] = useState<'home' | 'dashboard' | 'shortlisted' | 'compare' | 'methodology' | 'about'>('home');
  const [evaluationResult, setEvaluationResult] = useState<any>(null);

  return (
    <div className="min-h-screen bg-[#0A0118] text-gray-100">
      {/* Background gradient overlay */}
      <div className="fixed inset-0 bg-gradient-to-br from-[#0A0118] via-[#1E1433] to-[#0A0118] pointer-events-none" />
      
      {/* Animated background particles effect */}
      <div className="fixed inset-0 opacity-20 pointer-events-none">
        <div className="absolute top-20 left-20 w-96 h-96 bg-purple-600 rounded-full mix-blend-multiply filter blur-3xl animate-pulse" />
        <div className="absolute top-40 right-20 w-96 h-96 bg-indigo-600 rounded-full mix-blend-multiply filter blur-3xl animate-pulse delay-1000" />
        <div className="absolute bottom-20 left-1/2 w-96 h-96 bg-pink-600 rounded-full mix-blend-multiply filter blur-3xl animate-pulse delay-500" />
      </div>

      <div className="relative z-10">
        <NavigationBar currentPage={currentPage} onNavigate={setCurrentPage} />
        
        <main className="container mx-auto px-6 py-12 max-w-7xl">
          {currentPage === 'home' && <Home onNavigate={setCurrentPage} />}
          {currentPage === 'dashboard' && <Dashboard evaluationResult={evaluationResult} setEvaluationResult={setEvaluationResult} />}
          {currentPage === 'compare' && <Compare />}
          {currentPage === 'shortlisted' && <Shortlisted />}
          {currentPage === 'methodology' && <Methodology />}
          {currentPage === 'about' && <About />}
        </main>
      </div>

      <Toaster position="top-right" />
    </div>
  );
}