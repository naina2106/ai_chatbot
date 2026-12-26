import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import { disconnectSocket, getSocket } from '../services/socket';

const AuthContext = createContext(null);

export function applyThemeClass(themeMode = 'dark') {
  if (typeof window === 'undefined') return;
  const root = document.documentElement;
  const prefersDark =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldBeDark = themeMode === 'dark' || (themeMode === 'system' && prefersDark);
  root.classList.toggle('dark', shouldBeDark);
  try {
    window.localStorage.setItem('ai_chatbot_theme', themeMode);
  } catch {
    // ignore
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [health, setHealth] = useState(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [themeMode, setThemeModeState] = useState('dark');

  useEffect(() => {
    const savedTheme =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('ai_chatbot_theme') || 'dark'
        : 'dark';
    setThemeModeState(savedTheme);
    applyThemeClass(savedTheme);

    api
      .health()
      .then((h) => setHealth(h))
      .catch(() => setHealth(null));

    const existingToken = getStoredToken();
    if (!existingToken) {
      setLoading(false);
      return;
    }

    setToken(existingToken);
    api
      .me()
      .then(({ user: loadedUser }) => {
        setUser(loadedUser);
        const preferredTheme = loadedUser?.preferences?.themeMode || savedTheme;
        setThemeModeState(preferredTheme);
        applyThemeClass(preferredTheme);
      })
      .catch(() => {
        setStoredToken(null);
        setToken(null);
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!token || !user) {
      disconnectSocket();
      setSocketConnected(false);
      return;
    }

    const socket = getSocket(token);
    if (!socket) return;

    const onConnect = () => setSocketConnected(true);
    const onDisconnect = () => setSocketConnected(false);

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    setSocketConnected(socket.connected);

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
    };
  }, [token, user]);

  const setThemeMode = useCallback((mode) => {
    setThemeModeState(mode);
    applyThemeClass(mode);
  }, []);

  const login = useCallback(async (email, password) => {
    const data = await api.login({ email, password });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    const mode = data.user?.preferences?.themeMode || 'dark';
    setThemeModeState(mode);
    applyThemeClass(mode);
    return data.user;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const data = await api.register({ name, email, password });
    setStoredToken(data.token);
    setToken(data.token);
    setUser(data.user);
    const mode = data.user?.preferences?.themeMode || 'dark';
    setThemeModeState(mode);
    applyThemeClass(mode);
    return data.user;
  }, []);

  const logout = useCallback(() => {
    setStoredToken(null);
    disconnectSocket();
    setToken(null);
    setUser(null);
    setSocketConnected(false);
  }, []);

  const updatePreferences = useCallback(
    async (partialPrefs) => {
      const data = await api.updatePreferences(partialPrefs);
      setUser(data.user);
      if (partialPrefs.themeMode) {
        setThemeModeState(partialPrefs.themeMode);
        applyThemeClass(partialPrefs.themeMode);
      }
      return data.preferences;
    },
    []
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        health,
        socketConnected,
        themeMode,
        setThemeMode,
        login,
        register,
        logout,
        updatePreferences,
        isAuthenticated: Boolean(user && token),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
