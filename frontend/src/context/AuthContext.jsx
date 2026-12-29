import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const API_BASE = 'https://skillbridge-backend-0exi.onrender.com/api';

const safeParseJson = async (res) => {
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return await res.json();
  }
  const rawText = await res.text();
  throw new Error(rawText || `Server responded with status ${res.status}`);
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('skillbridge_token') || '');
  const [mode, setMode] = useState(localStorage.getItem('skillbridge_mode') || 'informal');
  const [loading, setLoading] = useState(true);

  // Fetch current user on mount or token change
  useEffect(() => {
    if (token) {
      fetchUser(token);
    } else {
      setLoading(false);
    }
  }, [token]);

  const fetchUser = async (authToken) => {
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: { Authorization: `Bearer ${authToken}` }
      });
      if (res.ok) {
        const userData = await safeParseJson(res);
        setUser(userData);
        setMode(userData.preferredMode || 'informal');
        localStorage.setItem('skillbridge_mode', userData.preferredMode || 'informal');
      } else {
        logout();
      }
    } catch (e) {
      console.error('Failed to fetch user:', e);
    } finally {
      setLoading(false);
    }
  };

  const registerUser = async (payload) => {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    const data = await safeParseJson(res);

    if (!res.ok) {
      throw new Error(data.error || 'Registration failed');
    }

    setToken(data.token);
    setUser(data.user);
    setMode(data.user.preferredMode || 'informal');
    localStorage.setItem('skillbridge_token', data.token);
    localStorage.removeItem('skillbridge_logged_out');
    localStorage.setItem('skillbridge_mode', data.user.preferredMode || 'informal');
    return data.user;
  };

  const loginUser = async (identifier, password) => {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ identifier, password })
    });

    const data = await safeParseJson(res);

    if (!res.ok) {
      throw new Error(data.error || 'Login failed');
    }

    setToken(data.token);
    setUser(data.user);
    setMode(data.user.preferredMode || 'informal');
    localStorage.setItem('skillbridge_token', data.token);
    localStorage.removeItem('skillbridge_logged_out');
    localStorage.setItem('skillbridge_mode', data.user.preferredMode || 'informal');
    return data.user;
  };

  const loginWithOtp = async (phoneOrEmail, otp, role = 'seeker') => {
    const isEmail = phoneOrEmail.includes('@');
    const body = isEmail ? { email: phoneOrEmail, otp, role } : { phone: phoneOrEmail, otp, role };

    const res = await fetch(`${API_BASE}/auth/otp`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    const data = await safeParseJson(res);

    if (!res.ok) {
      throw new Error(data.error || 'Login failed');
    }

    setToken(data.token);
    setUser(data.user);
    setMode(data.user.preferredMode || 'informal');
    localStorage.setItem('skillbridge_token', data.token);
    localStorage.removeItem('skillbridge_logged_out');
    localStorage.setItem('skillbridge_mode', data.user.preferredMode || 'informal');
    return data.user;
  };

  const updateProfileSetup = async (formData) => {
    const res = await fetch(`${API_BASE}/users/profile-setup`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
      body: formData
    });

    const updated = await safeParseJson(res);

    if (!res.ok) {
      throw new Error(updated.error || 'Failed to save profile setup');
    }

    setUser(updated);
    return updated;
  };

  const toggleMode = async (newMode) => {
    setMode(newMode);
    localStorage.setItem('skillbridge_mode', newMode);

    if (token) {
      try {
        const res = await fetch(`${API_BASE}/users/mode`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({ preferredMode: newMode })
        });
        if (res.ok) {
          const updated = await safeParseJson(res);
          setUser(updated);
        }
      } catch (e) {
        console.error('Failed to save mode on server:', e);
      }
    }
  };

  const logout = () => {
    setToken('');
    setUser(null);
    localStorage.removeItem('skillbridge_token');
    localStorage.removeItem('skillbridge_mode');
    localStorage.setItem('skillbridge_logged_out', '1');
    setLoading(false);
  };

  const refreshProfile = () => {
    if (token) fetchUser(token);
  };

  return (
    <AuthContext.Provider value={{
      user,
      token,
      mode,
      loading,
      registerUser,
      loginUser,
      loginWithOtp,
      updateProfileSetup,
      toggleMode,
      logout,
      refreshProfile,
      API_BASE
    }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
