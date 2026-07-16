import React, { useState } from 'react'
import { adminLayoutStyles as s } from '../assets/dummyStyles'
import Sidebar from '../components/Sidebar'
import { useAuth } from '../shared/AuthContext';
import { useLibrary } from '../shared/LibraryContext';
import { Outlet, useNavigate } from 'react-router-dom';
import logo from '../assets/Rofoof.png';
import { RefreshCw } from 'lucide-react';


const navItems = [
  {
    label: "Admin Dashboard",
    description: "Library office analytics",
    href: "/admin/dashboard",
    match: "/admin/dashboard",
    icon: "dashboard",
  },
  {
    label: "Books Page",
    description: "Inventory, fines, and returns",
    href: "/admin/books",
    match: "/admin/books",
    icon: "books",
  },
  {
    label: "Add Book",
    description: "Add new books to catalog",
    href: "/admin/add-book",
    match: "/admin/add-book",
    icon: "books",
  },
  {
    label: "Requests",
    description: "Review borrow requests",
    href: "/admin/requests",
    match: "/admin/requests",
    icon: "alerts",
  },
  {
    label: "Users Page",
    description: "Student-wise issue history",
    href: "/admin/users",
    match: "/admin/users",
    icon: "users",
  },
  {
    label: "Fine Page",
    description: "Overdue fine rules and settings",
    href: "/admin/fines",
    match: "/admin/fines",
    icon: "alerts",
  },
];



const AdminLayout = () => {

    const {currentUser , logout} = useAuth();
    const { fetchCatalogBooks, fetchPendingRequests, fetchManualIssues } = useLibrary();
    const navigate = useNavigate();
    const [refreshing, setRefreshing] = useState(false);

    const handleRefresh = async () => {
      if (refreshing) return;
      setRefreshing(true);
      try {
        await Promise.all([
          fetchCatalogBooks(),
          fetchPendingRequests(),
          fetchManualIssues(),
          new Promise(res => setTimeout(res, 1500)) // minimum visible delay
        ]);
      } finally {
        setRefreshing(false);
      }
    };


    const footerItems = currentUser
  ? [
      {
        label: "Logout",
        icon: "login",
        kind: "primary",
        action: () => {
          logout();
          navigate("/login");
        },
      },
    ]
  : [];
    
    return (
        <div className={s.layoutContainer}>
          <Sidebar title="Library Office" subtitle="College admin controls" badge="Admin Section" navItems={navItems} footerItems={footerItems} accent='admin' logoSrc={logo}/> 

             <main className={s.mainContent}>
                <div className={s.innerContainer}>
                  {/* Floating Refresh Button */}
                  <div className="flex justify-end mb-4">
                    <button
                      onClick={handleRefresh}
                      title="Refresh all data"
                      className="inline-flex items-center gap-2 rounded-xl border border-library-ink/10 bg-white/80 px-4 py-2 text-sm font-semibold text-library-ink shadow-sm backdrop-blur transition hover:bg-white hover:shadow-md active:scale-95"
                    >
                      <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                      {refreshing ? 'Refreshing...' : 'Refresh'}
                    </button>
                  </div>
                  <Outlet/>
                </div>
             </main>
            </div>
    )
}

export default AdminLayout;