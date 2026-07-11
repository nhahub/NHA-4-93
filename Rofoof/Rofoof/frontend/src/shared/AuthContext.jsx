import { createContext, useContext, useEffect, useState } from "react";


const AuthContext = createContext(null);
const SESSION_KEY ="library-auth-session"
const TOKEN_KEY ="library-auth-token"
const API_BASE_URL ="http://localhost:5000/api/auth"
const defaultAccounts =[];

const mapUserToFrontend = (user) => {
  if (!user) return null;
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone || "",
    role: user.role,
    department: user.department || "General",
    stream: user.stream || "General",
    academicYear: user.year || "1st Year",
    semester: user.semester || "Semester 1",
    rollNumber: user.rollno || user.rollNo || "",
    studentId: user.studentId || `ST-${user._id.slice(-6)}`,
    createdAt: user.createdAt,
  };
};

export const AuthProvider = ({children}) =>{

  const [accounts, setAccounts] = useState(defaultAccounts);
  // Initialize currentUser synchronously from localStorage to avoid flashing redirect on refresh
  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const session = localStorage.getItem(SESSION_KEY);
      return session ? JSON.parse(session) : null;
    } catch {
      return null;
    }
  });
  // Start ready=true if we already have a session in localStorage so there's no blocking flash
  const [ready, setReady] = useState(() => {
    const hasToken = Boolean(localStorage.getItem(TOKEN_KEY));
    const hasSession = Boolean(localStorage.getItem(SESSION_KEY));
    // If both token and session exist, we're ready immediately (no need to block render)
    return !hasToken || hasSession;
  });

//   if user (admin) get all regestered user from  DB

const fetchRegisteredUsers = async (token) => {
    try {
      const response = await fetch(`${API_BASE_URL}/users`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && Array.isArray(data.users)) {
          const fetchedAccounts = data.users
            .map(mapUserToFrontend)
            .sort(
              (a, b) =>
                new Date(b.createdAt ?? 0).getTime() -
                new Date(a.createdAt ?? 0).getTime(),
            );

          setAccounts((current) => {
            const merged = [...fetchedAccounts];
            defaultAccounts.forEach((account) => {
              const exists = merged.some(
                (item) =>
                  item.email.toLowerCase() === account.email.toLowerCase(),
              );
              if (!exists) {
                merged.push(account);
              }
            });
            return merged;
          });
        }
      }
    } catch (error) {
      console.error("Error fetching users from backend:", error);
    }
  };

//   to fetch user profile details

  const clearSession = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
  };

  useEffect(() => {
    const initializeAuth = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      const session = localStorage.getItem(SESSION_KEY);

      if (!token || !session) {
        setCurrentUser(null);
        setReady(true);
        return;
      }

      // currentUser already restored synchronously above,
      // mark ready immediately so ProtectedRoute shows the page
      setReady(true);

      // Silently verify with backend in background
      try {
        const response = await fetch(`${API_BASE_URL}/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.user) {
            const mappedUser = mapUserToFrontend(data.user);
            setCurrentUser(mappedUser);
            localStorage.setItem(SESSION_KEY, JSON.stringify(mappedUser));
            if (mappedUser.role === "admin") {
              await fetchRegisteredUsers(token);
            }
          }
          // If data.success is false but response.ok — keep local session
        } else if (response.status === 401) {
          // Only logout on explicit 401 (token expired/invalid)
          clearSession();
        }
        // For 500, 404, network errors — keep local session alive
      } catch {
        // Backend unreachable — keep local session, do nothing
      }
    };

    initializeAuth();

    // Listen for storage changes from other tabs to keep session in sync
    const handleStorageChange = (e) => {
      if (e.key === TOKEN_KEY || e.key === SESSION_KEY) {
        window.location.reload();
      }
    };
    window.addEventListener("storage", handleStorageChange);
    return () => window.removeEventListener("storage", handleStorageChange);
  }, []);

//   to login

 const login = async ({ email, password, role }) => {
    try {
      console.log("AuthContext: Sending login request to backend...");
      const response = await fetch(`${API_BASE_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      });

      const data = await response.json();
      console.log("AuthContext: Backend response:", {
        status: response.status,
        data,
      });

      if (!response.ok) {
        console.warn("AuthContext: Login failed with status", response.status);
        return {
          ok: false,
          error: data.message || "Invalid credentials. Please try again.",
        };
      }

      if (data.success && data.token && data.user) {
        const mappedUser = mapUserToFrontend(data.user);
        console.log("AuthContext: User mapped successfully:", mappedUser);

        if (role && mappedUser.role !== role) {
          console.warn(
            "AuthContext: Role mismatch. Expected:",
            role,
            "Got:",
            mappedUser.role,
          );
          return {
            ok: false,
            error:
              role === "admin"
                ? "This account is not an admin account."
                : "This account is not a student account.",
          };
        }

        localStorage.setItem(TOKEN_KEY, data.token);
        localStorage.setItem(SESSION_KEY, JSON.stringify(mappedUser));
        setCurrentUser(mappedUser);
        console.log("AuthContext: User successfully logged in and stored");

        if (mappedUser.role === "admin") {
          await fetchRegisteredUsers(data.token);
        }

        return { ok: true, user: mappedUser };
      }

      console.warn("AuthContext: Response missing required fields");
      return { ok: false, error: "Authentication failed" };
    } catch (error) {
      console.error("AuthContext: API login error:", error);
      const account = defaultAccounts.find(
        (item) =>
          item.email.toLowerCase() === email.trim().toLowerCase() &&
          item.password === password,
      );

      if (account) {
        console.log("AuthContext: Using offline fallback account");
        if (role && account.role !== role) {
          return {
            ok: false,
            error:
              role === "admin"
                ? "This account is not an admin account."
                : "This account is not a student account.",
          };
        }
        localStorage.setItem(TOKEN_KEY, "mock-demo-token");
        localStorage.setItem(SESSION_KEY, JSON.stringify(account));
        setCurrentUser(account);
        return { ok: true, user: account };
      }

      console.error("AuthContext: No fallback available");
      return {
        ok: false,
        error:
          "Server connection failed. Please ensure the backend is running on http://localhost:5000",
      };
    }
  };

  const logout = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(SESSION_KEY);
    setCurrentUser(null);
  };

//   to regester

// step 1: to regester account and otp send
  const registerStudent = async ({ name, email, phone, password }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ name, email, phone, password }),
      });

      const data = await response.json();
      if (!response.ok) {
        return { ok: false, error: data.message || "Registration failed" };
      }
      return { ok: true, message: data.message };
    } catch (error) {
      console.error("Register API error:", error);
      return {
        ok: false,
        error: "Failed to connect to authentication server.",
      };
    }
  };

//   step 2 : otp verfication

 const verifyOtpCode = async ({ email, otp }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();
      if (!response.ok) {
        return { ok: false, error: data.message || "OTP verification failed" };
      }
      return { ok: true, message: data.message };
    } catch (error) {
      console.error("OTP API error:", error);
      return {
        ok: false,
        error: "Failed to connect to authentication server.",
      };
    }
  };

//   final step to complete profile
  const completeProfileData = async ({
    email,
    department,
    stream,
    semester,
    academicYear,
    rollNumber,
  }) => {
    try {
      const response = await fetch(`${API_BASE_URL}/complete-profile`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          department,
          stream,
          semester,
          year: academicYear,
          rollNo: rollNumber,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        return {
          ok: false,
          error: data.message || "Profile completion failed",
        };
      }
      return { ok: true, message: data.message };
    } catch (error) {
      console.error("Complete Profile API error:", error);
      return {
        ok: false,
        error: "Failed to connect to authentication server.",
      };
    }
  };

  const signup = async (form) => {
    return completeProfileData(form);
  };

  const accountExists = async (email) => {
    return accounts.some(
      (item) => item.email.toLowerCase() === email.trim().toLowerCase(),
    );
  };

  const updateProfile = async (updates) => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      return { ok: false, error: "No active token found." };
    }

    try {
      const response = await fetch(`${API_BASE_URL}/update-profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: updates.name,
          email: updates.email,
          phone: updates.phone,
          department: updates.department,
          stream: updates.stream,
          semester: updates.semester,
          academicYear: updates.academicYear,
          rollNumber: updates.rollNumber,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        return { ok: false, error: data.message || "Profile update failed" };
      }

      if (data.success && data.user) {
        const mappedUser = mapUserToFrontend(data.user);
        localStorage.setItem(SESSION_KEY, JSON.stringify(mappedUser));
        setCurrentUser(mappedUser);

        setAccounts((current) =>
          current.map((item) =>
            item.email === mappedUser.email ? mappedUser : item,
          ),
        );

        return { ok: true, user: mappedUser };
      }
      return { ok: false, error: "Failed to update profile details" };
    } catch (error) {
      console.error("Update Profile API error:", error);
      return {
        ok: false,
        error: "Failed to connect to authentication server.",
      };
    }
  }; // to update profile



    return(
        <AuthContext.Provider
        value={{
            accounts,
            currentUser,
            login,
            logout,
            ready,
            signup,
            registerStudent,
            verifyOtpCode,
            completeProfileData,
            accountExists,
            updateProfile,
        }}>
            {children}
        </AuthContext.Provider>
    )
}

export const  useAuth = () => {
  const context = useContext(AuthContext);
  if(!context){
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return context;
}
