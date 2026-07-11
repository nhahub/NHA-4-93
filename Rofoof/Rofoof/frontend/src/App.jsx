import React from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home'
import Login from './pages/Login'
import Signup from './pages/Signup'
import ProtectedRoute from './shared/ProtectedRoute'
import AdminLayout from './admin/AdminLayout'
import AdminDashboardPage from './admin/AdminDashboardPage'
import AdminBookspage from './admin/AdminBooksPage'
import AdminAddBookPage from './admin/AdminAddBookPage'
import AdminRequestsPage from './admin/AdminRequestsPage'
import AdminUsersPage from './admin/AdminUsersPage'
import AdminFinesPage from './admin/AdminFinesPage'
import UserLayout from './user/UserLayout'
import UserDashboardPage from './user/UserDashboardPage'
import UserBooksPage from './user/UserBooksPage'
import BrowseBooksPage from './user/BrowseBooksPage'
import UserEditProfile from './user/UserEditProfile'

const App = () => {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />

      {/* Protected Route */}
      {/* Admin */}
      <Route element={<ProtectedRoute allowedRole="admin"/>}>
        <Route path='/admin' element={<AdminLayout/>}>
         <Route index element = {<Navigate to='/admin/dashboard' replace/>} />
          <Route path="dashboard" element ={<AdminDashboardPage/>} />
          <Route path="books" element={<AdminBookspage/>}/>
          <Route path="add-book" element={<AdminAddBookPage/>}/>
          <Route path="requests" element={<AdminRequestsPage/>}/>
          <Route path='users' element={<AdminUsersPage/>}/>
          <Route path='fines' element={<AdminFinesPage/>}/>
         </Route>
        </Route>
        <Route element ={<ProtectedRoute allowedRole="user"/>}>
        <Route path='/user' element={<UserLayout/>}>
        <Route index element={<Navigate to='/user/dashboard' replace/>}/>
        <Route path='dashboard' element={<UserDashboardPage/>}/>
        <Route path="browse-books" element={<BrowseBooksPage/>} />
        <Route path="books" element={<UserBooksPage/>} />
        <Route path="profile" element={<UserEditProfile/>}/>
        </Route>
        </Route>
          <Route path="*" element={<Navigate to="/" replace/>}/>
    </Routes>
  )
}

export default App
