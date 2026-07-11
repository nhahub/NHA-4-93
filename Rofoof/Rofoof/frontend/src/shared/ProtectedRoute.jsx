import React from "react";
import { protectedRouteStyles as s } from "../assets/dummyStyles";
import { useAuth } from "./AuthContext";
import { Navigate, Outlet, useLocation } from "react-router-dom";

const ProtectedRoute = ({ allowedRole }) => {
    const { currentUser, ready } = useAuth();
    const location = useLocation();


    if (!ready) {
        console.log("Protected Route : Auth not ready yet");
        return (
            <div className={s.loadingContainer}>
                <div className={s.loadingCard}>
                  Loading Your library Workspace
                </div>
            </div>
        )
    }

    if(!currentUser){
        const hasToken = localStorage.getItem("library-auth-token");
        console.log("Protected Route : No user currentUser has token" ,
            !!hasToken ,
            "AllowedRole :",
            allowedRole
        );
        if(hasToken){
            return(
                <div className={s.loadingContainer}>
                  <div className={s.loadingCard}>
                    Syncing your Workspace...
                  </div>
                </div>
            )
        }
        return <Navigate to="/login" state={{from : location.pathname}} replace />
    }
    console.log("Protected Route : CurrentUser",
        currentUser.role,
        "allowedRole :",
        allowedRole
    );
    if(currentUser.role !== allowedRole){
        console.warn("ProtectedRoute : Role mismatch");
        return <Navigate to='/login' replace state={{
            from: location.pathname
        }} />
}

    console.log("protectedRoute : Access Granted");
    return <Outlet/>

}


export default ProtectedRoute;