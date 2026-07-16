import React, { useState } from "react";
import { userLayoutStyles as s} from "../assets/dummyStyles";
import logoSrc from '../assets/rofoof.png';
import Sidebar from "../components/Sidebar";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../shared/AuthContext";
import { useLibrary } from "../shared/LibraryContext";
import { Outlet } from "react-router-dom";
import { RefreshCw } from 'lucide-react';

const navItems = [
  {
    label: "Student Dashboard",
    description: "Your college library overview",
    href: "/user/dashboard",
    match: "/user/dashboard",
    icon: "dashboard",
  },
  {
    label: "Browse Library",
    description: "Search and request books",
    href: "/user/browse-books",
    match: "/user/browse-books",
    icon: "books",
  },
  {
    label: "Books Page",
    description: "Issued books, fines, and due dates",
    href: "/user/books",
    match: "/user/books",
    icon: "books",
  },
  {
    label: "Edit Profile",
    description: "Update your student information",
    href: "/user/profile",
    match: "/user/profile",
    icon: "users",
  },
];



const UserLayout = () => {
     const {currentUser , logout} = useAuth();
     const { fetchCatalogBooks, fetchManualIssues } = useLibrary();
     const navigate = useNavigate();
     const [refreshing, setRefreshing] = useState(false);

     const handleRefresh = async () => {
       if (refreshing) return;
       setRefreshing(true);
       try {
         await Promise.all([
           fetchCatalogBooks(),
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
            <Sidebar title="Student Desk" subtitle="College library access"
            badge="Stedent section" navItems={navItems} footerItems={footerItems}
            logoSrc={logoSrc} />

            <main className={s.mainContent}>
        <div className={s.innerContainer}>
            {/* Refresh Button */}
            <div className="flex justify-end mb-4">
              <button
                onClick={handleRefresh}
                title="Refresh data"
                className="inline-flex items-center gap-2 rounded-xl border border-library-ink/10 bg-white/80 px-4 py-2 text-sm font-semibold text-library-ink shadow-sm backdrop-blur transition hover:bg-white hover:shadow-md active:scale-95"
              >
                <RefreshCw size={16} className={refreshing ? 'animate-spin' : ''} />
                {refreshing ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>
            <Outlet />
        </div>
            </main>
        </div>
    );
};

export default UserLayout;