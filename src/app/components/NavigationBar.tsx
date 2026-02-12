import { FileText, Info, LayoutDashboard, Star, Sparkles, Scale, Home } from 'lucide-react';
import { Button } from '@/app/components/ui/button';

interface NavigationBarProps {
  currentPage: 'home' | 'dashboard' | 'shortlisted' | 'compare' | 'methodology' | 'about';
  onNavigate: (page: 'home' | 'dashboard' | 'shortlisted' | 'compare' | 'methodology' | 'about') => void;
}

export function NavigationBar({ currentPage, onNavigate }: NavigationBarProps) {
  const navItems = [
    { id: 'home' as const, label: 'Home', icon: Home },
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'compare' as const, label: 'Compare', icon: Scale },
    { id: 'shortlisted' as const, label: 'Shortlisted', icon: Star },
    { id: 'methodology' as const, label: 'Methodology', icon: FileText },
    { id: 'about' as const, label: 'About', icon: Info },
  ];

  return (
    <nav className="bg-[#120826]/80 backdrop-blur-xl border-b border-[#2D1B4E] sticky top-0 z-50 shadow-2xl">
      <div className="container mx-auto px-6">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center space-x-4">
            {/* Premium Royal Purple X Logo */}
            <div 
              className="relative group cursor-pointer"
              onClick={() => onNavigate('home')}
            >
              <div className="absolute inset-0 bg-purple-600/20 blur-xl group-hover:bg-purple-600/30 transition-all duration-300 rounded-full" />
              <svg width="56" height="56" viewBox="0 0 56 56" fill="none" xmlns="http://www.w3.org/2000/svg" className="relative">
                <defs>
                  <linearGradient id="leftRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#8B5CF6" />
                    <stop offset="50%" stopColor="#A78BFA" />
                    <stop offset="100%" stopColor="#7C3AED" />
                  </linearGradient>
                  
                  <linearGradient id="rightRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#6D28D9" />
                    <stop offset="50%" stopColor="#8B5CF6" />
                    <stop offset="100%" stopColor="#5B21B6" />
                  </linearGradient>
                  
                  <linearGradient id="accentRibbon" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#EC4899" />
                    <stop offset="50%" stopColor="#F472B6" />
                    <stop offset="100%" stopColor="#DB2777" />
                  </linearGradient>
                  
                  <filter id="softGlow">
                    <feGaussianBlur stdDeviation="1.5" result="coloredBlur"/>
                    <feMerge>
                      <feMergeNode in="coloredBlur"/>
                      <feMergeNode in="SourceGraphic"/>
                    </feMerge>
                  </filter>
                </defs>
                
                <path d="M 10 8 Q 14 10 18 14 L 28 24 L 38 34 Q 42 38 46 42 L 44 46 Q 40 44 36 40 L 28 32 L 20 24 Q 16 20 12 16 Z" 
                      fill="url(#leftRibbon)" 
                      filter="url(#softGlow)"
                      className="transition-all group-hover:opacity-100" 
                      opacity="0.95"/>
                
                <path d="M 46 8 Q 42 10 38 14 L 28 24 L 18 34 Q 14 38 10 42 L 12 46 Q 16 44 20 40 L 28 32 L 36 24 Q 40 20 44 16 Z" 
                      fill="url(#rightRibbon)" 
                      filter="url(#softGlow)"
                      className="transition-all group-hover:opacity-100" 
                      opacity="0.95"/>
                
                <circle cx="28" cy="28" r="4" fill="url(#accentRibbon)" opacity="0.9" filter="url(#softGlow)"/>
                <circle cx="28" cy="28" r="2" fill="#FFFFFF" opacity="0.7"/>
              </svg>
            </div>
            
            {/* Brand Text with Premium Styling */}
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-3xl font-black tracking-tight">
                  <span className="bg-gradient-to-r from-purple-400 via-pink-400 to-purple-400 bg-clip-text text-transparent">
                    X-HIRE
                  </span>
                </h1>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-purple-600/20 rounded-lg border border-purple-500/30 backdrop-blur-sm">
                  <Sparkles className="w-3 h-3 text-purple-400" />
                  <span className="text-xs font-bold text-purple-300 tracking-wide">
                    AI POWERED
                  </span>
                </div>
              </div>
              <p className="text-xs text-purple-300/70 tracking-wider font-medium mt-0.5">
                Next-Gen Resume Intelligence
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = currentPage === item.id;
              return (
                <Button
                  key={item.id}
                  variant={isActive ? 'default' : 'ghost'}
                  size="default"
                  onClick={() => onNavigate(item.id)}
                  className={`
                    relative group transition-all duration-200 font-semibold
                    ${isActive 
                      ? 'bg-gradient-to-r from-purple-600 to-purple-700 hover:from-purple-500 hover:to-purple-600 text-white shadow-lg shadow-purple-600/50' 
                      : 'text-purple-200 hover:text-white hover:bg-purple-900/30'
                    }
                  `}
                >
                  {isActive && (
                    <div className="absolute inset-0 bg-purple-400/20 blur-xl rounded-lg" />
                  )}
                  <Icon className="w-4 h-4 mr-2 relative z-10" />
                  <span className="relative z-10">{item.label}</span>
                </Button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}