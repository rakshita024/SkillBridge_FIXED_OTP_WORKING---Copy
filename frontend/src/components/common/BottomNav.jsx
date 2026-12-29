import React from 'react';
import { NavLink } from 'react-router-dom';
import { Home, Briefcase, PlusCircle, GraduationCap, MessageSquare, User, Shield, FileText, Building2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const BottomNav = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  const isSeeker = !user || user.role === 'seeker';
  const isEmployer = user?.role === 'employer';
  const isAdmin = user?.role === 'admin';

  const navItems = [
    { to: '/', label: t('home', 'Home'), icon: Home },
    { to: '/jobs', label: t('jobs', 'Jobs'), icon: Briefcase },
  ];

  if (isSeeker) {
    navItems.push({ to: '/applications', label: t('my_applications', 'Applications'), icon: FileText });
  } else if (isEmployer || isAdmin) {
    navItems.push({ to: '/post-job', label: t('post_job', 'Post Job'), icon: PlusCircle });
    navItems.push({ to: '/employer/dashboard', label: t('employer_dash', 'Dashboard'), icon: Building2 });
  }

  if (isAdmin) {
    navItems.push({ to: '/admin', label: 'Admin', icon: Shield });
  }

  navItems.push({ to: '/messages', label: t('messages', 'Chat'), icon: MessageSquare });
  navItems.push({ to: '/profile', label: t('profile', 'Profile'), icon: User });

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 bg-white border-t border-slate-200 shadow-lg md:hidden">
      <div className="max-w-md mx-auto px-2 py-1.5 flex items-center justify-around">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex flex-col items-center py-1 px-2 rounded-xl transition-all ${
                  isActive
                    ? 'text-[#1D4ED8] font-bold scale-105'
                    : 'text-slate-500 font-medium hover:text-slate-800'
                }`
              }
            >
              <Icon className="w-5 h-5 mb-0.5" />
              <span className="text-[10px] font-heading leading-none">{item.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
};
