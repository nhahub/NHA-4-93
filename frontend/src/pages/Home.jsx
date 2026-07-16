import React, { useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import {BookMarked, Users, ShieldCheck, ArrowRight} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../shared/AuthContext";
import {createElement} from "react";
import { homeStyles as s } from "../assets/dummyStyles";
const navItems = [
  {
    label: "Student Dashboard",
    description: "Open issued books, fines, and profile details",
    href: "/user/dashboard",
    match: "/user",
    icon: "dashboard",
  },
  {
    label: "Admin Dashboard",
    description: "Manage student issues, returns, and fines",
    href: "/admin/dashboard",
    match: "/admin",
    icon: "admin",
  },
];

const features = [
  {
    icon: BookMarked,
    title: "Manual book issuing",
    text: "Track manual book issues, due dates, returns, and dynamic fine calculations in one workflow.",
  },
  {
    icon: Users,
    title: "Student self-service",
    text: "Students can review borrowed books, pending fines, academic details, and recent activity quickly.",
  },
  {
    icon: ShieldCheck,
    title: "Admin desk controls",
    text: "Library staff can manage student records, manual book issues, overdue items, and fine settings from the admin area.",
  },
];

const Home = () => {

  const { currentUser, logout } = useAuth();
  const navigate = useNavigate();


  const footerItems = currentUser
    ? [
        {
          label: "Logout",
          icon: "login",
          kind: "primary",
          action: () => {
            logout();
            navigate("/");
          },
        },
      ]
    : [
        { label: "Login", href: "/login", icon: "login", kind: "primary" },
        {
          label: "Sign Up",
          href: "/signup",
          icon: "signup",
          kind: "secondary",
        },
      ];
    return (
        <div className={s.layoutContainer}>
            <Sidebar 
            title="Rofoof" 
            subtitle="Library Management System" 
            // badge="Beautiful theme"
            navItems={navItems}
            footerItems={footerItems}
            />
            <main className={s.mainContent}>
              <div className={s.innerContainer}>
                <section className={s.heroSection}>
                  <div className={s.heroGrid}>
                    <div>
                      <span className={s.heroBadge}>Library Mangement Website</span>
                      <h1 className={s.heroTitle}>Manage Students, books , returns, and fines in one library dashboard .</h1>
                      <p className={s.heroText}>This library management portal gives student a focuced borrowing dashboard and gives admins a  practical workspace for manual circulation , user records and overdue tracking.</p>
                      <div className={s.heroButtons}>
                         {currentUser ? (
                          <Link to={
                            currentUser.role ==="admin" ?
                            "/admin/dashboard":
                            "/user/dashboard"
                          } className={s.heroButtonPrimary} >
                          Go To Dashboard
                          <ArrowRight size={16} />
                          </Link>
                         ) : (
                           <>
                           <Link to='/signup' className={s.heroButtonPrimary}>
                           Create Account
                           <ArrowRight size={16}/>
                           </Link>

                            <Link to='/login' className={s.heroButtonSecondary}>
                           Login Now
                           <ArrowRight size={16}/>
                           </Link>
                           </>
                         )}
                      </div>
                    </div>
                    <div className="grid gap-4">
                     <div className={s.infoCard}>
                      <p className={s.infoCardLabel}>Library workflow</p>
                      <p className={s.infoCardTitle}>Seperate student and admin dashboard built for daily library operations .  </p>
                      <p className={s.infoCardText}>Monitor issue activity , keep profile records updated , and track overdue follow-up without leaving the system .  </p>
                     </div>
                    </div>
                  </div>
                </section>
                <section className={s.featuresGrid}>
                  {features.map(({icon , title ,text}) =>(
                    <article className={s.featureCard} key={title}>
                      <span className={s.featureIconWrapper}>
                         {createElement(icon , {size: 24})}
                      </span>
                      <h2 className={s.featureTitle}>{title} </h2>
                      <p className={s.featureText}>{text} </p>
                    </article>
                  ))}
                  </section>
              </div>

            </main>
        </div>
    )
}

export default Home;