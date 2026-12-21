'use client';

import React, { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { 
  Zap, 
  Star, 
  Users, 
  Clock, 
  TrendingUp, 
  ArrowRight,
  Calendar,
  CheckCircle2,
  XCircle,
  Phone,
  CalendarDays,
  IndianRupee
} from 'lucide-react';

interface Lead {
  id: string;
  name: string;
  phone: string;
  event: string;
  guests: string;
  date: string;
  time: string;
  status: string;
  color: string;
}

interface VenueProfile {
  venueName?: string;
  subscriptionPlan?: string;
  isVerified?: boolean;
  onboardingComplete?: boolean;
}

interface Stat {
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
  trend: string;
  isUp: boolean;
}

interface DashboardOverviewProps {
  venueProfile: VenueProfile | null;
  userName?: string;
  recentLeads: Lead[];
  setActiveTab: (tab: string) => void;
  stats?: Stat[]; // Keep optional for backwards compatibility before page.tsx is updated
  averageRating?: number; // Receive averageRating directly
  setShowInquiryPopup: (val: boolean) => void;
}

const DashboardOverview = ({
  venueProfile,
  userName,
  recentLeads,
  setActiveTab,
  averageRating = 0,
  setShowInquiryPopup
}: DashboardOverviewProps) => {

  const [timeFilter, setTimeFilter] = useState<'today' | 'weekly' | 'monthly' | 'yearly' | 'all'>('today');

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 18) return 'Good afternoon';
    return 'Good evening';
  };

  const getLeadIcon = (status: string) => {
    switch (status) {
      case 'New': return <Zap size={16} />;
      case 'Contacted': return <Phone size={16} />;
      case 'Followups': return <CalendarDays size={16} />;
      case 'Quotation Send': return <IndianRupee size={16} />;
      case 'Booked': return <CheckCircle2 size={16} />;
      case 'Lost': return <XCircle size={16} />;
      default: return <Users size={16} />;
    }
  };

  // Compute stats locally based on timeFilter
  const filteredData = useMemo(() => {
    const now = new Date();
    
    // Helper to check if a date string is within the current filter range
    const isWithinRange = (dateString: string | undefined | null) => {
      if (timeFilter === 'all') return true;
      if (!dateString) return false;
      
      const date = new Date(dateString);
      if (isNaN(date.getTime())) return false;

      if (timeFilter === 'today') {
        return date.toDateString() === now.toDateString();
      }
      if (timeFilter === 'weekly') {
        const weekAgo = new Date();
        weekAgo.setDate(now.getDate() - 7);
        return date >= weekAgo;
      }
      if (timeFilter === 'monthly') {
        return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
      }
      if (timeFilter === 'yearly') {
        return date.getFullYear() === now.getFullYear();
      }
      return true;
    };

    // Filter leads by creation/update date
    const filteredLeads = recentLeads.filter((l: Lead & { updatedAt?: string; rawDate?: string; eventDate?: string }) => {
        // Use the updatedAt field so that when a lead changes status to "Booked" today, it reflects in today's stats.
        // Fall back to rawDate or eventDate if updatedAt isn't available.
        const relevantDate = l.updatedAt || l.rawDate || l.eventDate;
        if (relevantDate) return isWithinRange(relevantDate);
        return isWithinRange(l.date);
    });

    const totalLeads = filteredLeads.length;
    const bookedLeads = filteredLeads.filter(l => l.status === 'Booked').length;
    const lostLeads = filteredLeads.filter(l => l.status === 'Lost' || l.status === 'Lost Leads').length;
    
    const statsArray = [
      { 
        label: 'Total Leads', 
        value: totalLeads.toString(), 
        icon: <Users size={18} />, 
        iconStyle: 'bg-sky-50 text-sky-600 border-sky-100',
        barStyle: 'from-sky-500 via-blue-500 to-indigo-500',
        badgeStyle: 'bg-sky-50 text-sky-700 border-sky-100/60',
        trend: timeFilter === 'all' ? 'All Time' : 'Live', 
        footerText: 'Customer Inquiries',
        isUp: totalLeads > 0 
      },
      { 
        label: 'Booked Leads', 
        value: bookedLeads.toString(), 
        icon: <CheckCircle2 size={18} />, 
        iconStyle: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        barStyle: 'from-emerald-500 via-teal-500 to-emerald-400',
        badgeStyle: 'bg-emerald-50 text-emerald-700 border-emerald-100/60',
        trend: bookedLeads > 0 ? 'Converted' : '0%', 
        footerText: 'Confirmed Events',
        isUp: bookedLeads > 0 
      },
      { 
        label: 'Lost Leads', 
        value: lostLeads.toString(), 
        icon: <XCircle size={18} />, 
        iconStyle: 'bg-rose-50 text-rose-600 border-rose-100',
        barStyle: 'from-rose-500 via-pink-500 to-rose-400',
        badgeStyle: 'bg-rose-50 text-rose-700 border-rose-100/60',
        trend: lostLeads > 0 ? 'Follow-up' : '0%', 
        footerText: 'Closed / Missed',
        isUp: false 
      },
      { 
        label: 'Average Rating', 
        value: averageRating.toFixed(1), 
        icon: <Star size={18} />, 
        iconStyle: 'bg-amber-50 text-amber-600 border-amber-100',
        barStyle: 'from-amber-500 via-orange-500 to-amber-400',
        badgeStyle: 'bg-amber-50 text-amber-700 border-amber-100/60',
        trend: 'Out of 5.0', 
        footerText: 'Guest Feedback',
        isUp: true 
      },
    ];
    return { statsArray, filteredLeads };
  }, [recentLeads, timeFilter, averageRating]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 12 }} 
      animate={{ opacity: 1, y: 0 }} 
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="space-y-6"
    >
         {/* Overview Header Bar matching Admin Dashboard */}
         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
           <div>
             <h2 className="text-xl font-semibold text-slate-900 m-0">
               {getGreeting()}{userName ? `, ${userName}` : ''}
             </h2>
             <p className="text-xs text-slate-500 mt-1">
               Performance overview for {venueProfile?.venueName || 'your venue'}
             </p>
           </div>
           <div className="bg-white border border-slate-200/80 px-3.5 py-2 rounded-xl flex items-center shadow-xs relative cursor-pointer hover:border-slate-300 transition-colors self-start sm:self-auto">
              <Calendar size={15} className="text-slate-400 mr-2" />
              <select 
                value={timeFilter}
                onChange={(e) => setTimeFilter(e.target.value as 'today' | 'weekly' | 'monthly' | 'yearly' | 'all')}
                className="bg-transparent text-xs font-medium text-slate-700 outline-none pr-6 cursor-pointer appearance-none relative z-10"
              >
                 <option value="today">Today</option>
                 <option value="weekly">This Week</option>
                 <option value="monthly">This Month</option>
                 <option value="yearly">This Year</option>
                 <option value="all">All Time</option>
              </select>
              <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6"/></svg>
              </div>
           </div>
         </div>

         {/* Stat Cards Grid matching Admin Dashboard Cards */}
         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-5">
           {filteredData.statsArray.map((stat, i) => (
           <div
             key={i}
             className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:shadow-[0_8px_24px_rgba(15,23,42,0.06)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between relative overflow-hidden"
           >
              <div className={`absolute top-0 left-0 right-0 h-1 bg-gradient-to-r ${stat.barStyle}`} />
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${stat.iconStyle}`}>
                    {stat.icon}
                  </div>
                  <span className={`text-[10px] font-medium uppercase tracking-wider px-2 py-0.5 rounded-full border ${stat.badgeStyle}`}>
                    {stat.trend}
                  </span>
                </div>
                <p className="text-[11px] font-medium text-slate-400 uppercase tracking-wider mb-1">{stat.label}</p>
                <h3 className="text-2xl font-semibold text-slate-900 tracking-tight m-0">{stat.value}</h3>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                <span className="text-slate-400">{stat.footerText}</span>
                <span className="font-medium text-slate-600 flex items-center gap-0.5">
                  <TrendingUp size={12} className={stat.isUp ? 'text-emerald-500' : 'text-slate-400'} />
                </span>
              </div>
           </div>
          ))}
        </div>

       {/* Feed Section */}
       <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_2px_8px_rgba(15,23,42,0.03)] overflow-hidden flex flex-col">
             
             {/* Header */}
             <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                   <div className="w-2 h-2 rounded-full bg-emerald-500" />
                   <h2 className="text-base font-semibold text-slate-900 m-0">
                      Recent Activity
                   </h2>
                </div>
                <button onClick={() => setActiveTab('leads')} className="text-xs font-medium text-[#9d50bb] hover:opacity-80 transition-opacity flex items-center gap-1 cursor-pointer">
                   View All <ArrowRight size={14} />
                </button>
             </div>
             
             {/* Data Table / List */}
             <div className="flex-1 bg-slate-50/40 p-3 sm:p-4">
                {filteredData.filteredLeads.length > 0 ? (
                  <div className="space-y-2">
                    {[...filteredData.filteredLeads].slice(0, 5).map((lead) => (
                      <div 
                        key={lead.id}
                        onClick={() => setActiveTab('leads')}
                        className="group p-4 bg-white border border-slate-200/60 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between hover:shadow-sm hover:border-purple-200 transition-all cursor-pointer gap-3"
                      >
                         <div className="flex items-center gap-3.5">
                            <div className="w-9 h-9 rounded-xl bg-slate-50 flex items-center justify-center text-slate-500 group-hover:text-[#9d50bb] border border-slate-200/60 shrink-0 transition-colors">
                               {getLeadIcon(lead.status)}
                            </div>
                            <div>
                               <h4 className="text-sm font-medium text-slate-900 mb-0.5">{lead.name}</h4>
                               <div className="flex items-center gap-2 text-xs text-slate-500">
                                  <span className="flex items-center gap-1">
                                     <Clock size={12} className="opacity-70" /> {lead.date}
                                  </span>
                                  <span className="w-1 h-1 rounded-full bg-slate-300" />
                                  <span className="text-slate-600">{lead.event}</span>
                               </div>
                            </div>
                         </div>
                         
                         <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto">
                            <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium ${lead.color} border border-current/10`}>
                               {lead.status}
                            </span>
                         </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-14 px-6">
                     <div className="w-12 h-12 bg-white rounded-xl flex items-center justify-center text-slate-300 mb-3 shadow-xs border border-slate-200/70">
                        <Zap size={20} />
                     </div>
                     <h3 className="text-sm font-semibold text-slate-900 mb-1">No Leads Found</h3>
                     <p className="text-xs text-slate-500 mb-5 text-center max-w-xs">There are no leads matching your selected timeframe.</p>
                     
                     {venueProfile?.subscriptionPlan === 'free' || !venueProfile?.subscriptionPlan ? (
                        <button 
                          onClick={() => setShowInquiryPopup(true)}
                          className="px-5 py-2.5 grad-brand text-white text-xs font-medium rounded-xl hover:opacity-95 transition-opacity shadow-sm cursor-pointer"
                        >
                           Upgrade to Receive Leads
                        </button>
                     ) : null}
                  </div>
                )}
             </div>
          </div>
    </motion.div>
  );
};

export default React.memo(DashboardOverview);
