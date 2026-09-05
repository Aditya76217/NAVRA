import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserProfile, UserRole, DemoUserProfile } from '../types';
import { getMe, loginUser, registerUser, logoutUser, toggleWatchlistAPI, getDemoUsers } from '../services/api';

export interface RolePermissions {
  canViewWishlist: boolean;
  canManagePlatforms: boolean;
  canSimulateCorridor: boolean;
  canLogIncidents: boolean;
  canRetrainModels: boolean;
  canAccessZoneControl: boolean;
  canAccessDivisionControl: boolean;
  isZoneAuthorized: (zoneId?: string) => boolean;
  isDivisionAuthorized: (divisionId?: string) => boolean;
  isDivisionLevel: boolean;
  isRouteOperator: boolean;
}

interface AuthContextType {
  user: UserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  watchlist: string[];
  recentlyVisitedTrains: string[];
  demoUsers: DemoUserProfile[];
  permissions: RolePermissions;
  login: (usernameOrEmail: string, password?: string, roleOverride?: string) => Promise<void>;
  loginAs: (accountKey: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  logout: () => void;
  quickSwitchRole: (role: UserRole) => Promise<void>;
  toggleWatchlist: (trainId: string) => Promise<boolean>;
  isWatchlisted: (trainId: string) => boolean;
  recordVisitedTrain: (trainId: string) => void;
  unreadAlertsCount: number;
  setUnreadAlertsCount: React.Dispatch<React.SetStateAction<number>>;
  isWatchlistDrawerOpen: boolean;
  setIsWatchlistDrawerOpen: (open: boolean) => void;
}

const DEFAULT_USER: UserProfile = {
  id: 'usr-pass-01',
  name: 'Aarav Sharma',
  email: 'passenger@railpulse.in',
  role: 'PASSENGER',
  station_code: null,
  section: null,
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
  watchlist: ['12951', '12002', '22436'],
  phone: '+91 98765 43210',
  preferences: { sms_alerts: true, audio_announcements: true },
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    const saved = localStorage.getItem('railpulse_user');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.role && parsed.role !== 'PASSENGER') {
          return parsed;
        }
      } catch {
        return null;
      }
    }
    return null;
  });

  const [watchlist, setWatchlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('railpulse_watchlist');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return ['12951', '12002', '22436'];
      }
    }
    return ['12951', '12002', '22436'];
  });

  // Track the last 5 recently visited trains by passenger
  const [recentlyVisitedTrains, setRecentlyVisitedTrains] = useState<string[]>(() => {
    const saved = localStorage.getItem('railpulse_recent_trains');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return ['12951', '12002', '22436', '12424', '12301'];
      }
    }
    return ['12951', '12002', '22436', '12424', '12301'];
  });

  const [demoUsers, setDemoUsers] = useState<DemoUserProfile[]>([]);
  const [unreadAlertsCount, setUnreadAlertsCount] = useState<number>(3);
  const [isWatchlistDrawerOpen, setIsWatchlistDrawerOpen] = useState<boolean>(false);

  const activeRole: UserRole = user ? user.role : 'PASSENGER';

  const isZoneAuthorized = (zoneId?: string): boolean => {
    if (!zoneId) return false;
    if (activeRole === 'ADMIN') return true;
    if (activeRole === 'ZONE_CONTROLLER' && user?.zone_id?.toLowerCase() === zoneId.toLowerCase()) return true;
    return false;
  };

  const ZONE_DIVISIONS_MAP: Record<string, string[]> = {
    ncr: ['pryj', 'agc', 'jhs'],
    nr: ['dli', 'lko', 'umb'],
    cr: ['bb', 'bsl', 'ngp'],
    wr: ['bct', 'adi', 'brc'],
    er: ['hwh', 'sda'],
    ecr: ['dnr'],
  };

  const isDivisionAuthorized = (divisionId?: string): boolean => {
    if (!divisionId) return false;
    const did = divisionId.toLowerCase();
    if (activeRole === 'ADMIN') return true;
    const userZid = (user?.zone_id || '').toLowerCase();
    const constituentDivs = ZONE_DIVISIONS_MAP[userZid] || [];

    if (activeRole === 'ZONE_CONTROLLER') {
      // Zonal controllers have authority over every constituent division in their zone
      if (constituentDivs.includes(did)) return true;
      const allowed = (user?.authorized_divisions || []).map((d: string) => d.toLowerCase());
      if (allowed.includes(did)) return true;
      return false;
    }
    if (activeRole === 'DIVISION_CONTROLLER') {
      const allowed = (user?.authorized_divisions || (user?.division_id ? [user.division_id] : [])).map((d: string) => d.toLowerCase());
      if (allowed.includes(did)) return true;
      // Allow controllers to inspect peer divisions in their zone
      if (constituentDivs.includes(did)) return true;
      return false;
    }
    return false;
  };

  const permissions: RolePermissions = {
    canViewWishlist: activeRole === 'PASSENGER',
    canManagePlatforms: activeRole === 'STATION_MASTER' || activeRole === 'DIVISION_STATION_MASTER' || activeRole === 'ADMIN',
    canSimulateCorridor: activeRole === 'ZONE_CONTROLLER' || activeRole === 'SECTION_CONTROLLER' || activeRole === 'ROUTE_SECTION_OPERATOR' || activeRole === 'ADMIN',
    canLogIncidents: activeRole === 'ZONE_CONTROLLER' || activeRole === 'DIVISION_CONTROLLER' || activeRole === 'SECTION_CONTROLLER' || activeRole === 'ADMIN',
    canRetrainModels: activeRole === 'ADMIN',
    canAccessZoneControl: activeRole === 'ZONE_CONTROLLER' || activeRole === 'ADMIN',
    canAccessDivisionControl: activeRole === 'DIVISION_CONTROLLER' || activeRole === 'ZONE_CONTROLLER' || activeRole === 'ADMIN',
    isZoneAuthorized,
    isDivisionAuthorized,
    isDivisionLevel: activeRole === 'DIVISION_CONTROLLER' || activeRole === 'DIVISION_STATION_MASTER' || activeRole === 'ADMIN',
    isRouteOperator: activeRole === 'ROUTE_SECTION_OPERATOR',
  };

  const recordVisitedTrain = (trainId: string) => {
    if (!trainId) return;
    setRecentlyVisitedTrains((prev) => {
      const filtered = prev.filter((id) => id !== trainId);
      const updated = [trainId, ...filtered].slice(0, 5); // Keep exactly last 5
      localStorage.setItem('railpulse_recent_trains', JSON.stringify(updated));
      return updated;
    });
  };

  const DEMO_ACCOUNTS: DemoUserProfile[] = [
    {
      username: 'prayagraj.division',
      email: 'prayagraj.division@railpulse.in',
      name: 'Prayagraj Division Controller',
      role: 'DIVISION_CONTROLLER',
      zone_id: 'ncr',
      zone_name: 'North Central Railway',
      division_id: 'pryj',
      division_name: 'Prayagraj Division',
      authorized_divisions: ['pryj'],
      station_code: 'PRYJ',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      description: 'Prayagraj Division (NCR) Controller: manages PRYJ corridor, 6 active trains, line clearance & station board.',
      is_locked: false,
    },
    {
      username: 'agra.division',
      email: 'agra.division@railpulse.in',
      name: 'Agra Division Controller',
      role: 'DIVISION_CONTROLLER',
      zone_id: 'ncr',
      zone_name: 'North Central Railway',
      division_id: 'agc',
      division_name: 'Agra Division',
      authorized_divisions: ['agc'],
      station_code: 'AGC',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
      description: 'Agra Division (NCR) Controller: manages AGC corridor & Taj Express/Gatimaan routes (5 trains).',
      is_locked: false,
    },
    {
      username: 'jhansi.division',
      email: 'jhansi.division@railpulse.in',
      name: 'Jhansi (VGLJ) Division Controller',
      role: 'DIVISION_CONTROLLER',
      zone_id: 'ncr',
      zone_name: 'North Central Railway',
      division_id: 'jhs',
      division_name: 'Jhansi Division',
      authorized_divisions: ['jhs'],
      station_code: 'VGLJ',
      avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=100&auto=format&fit=crop&q=80',
      description: 'Jhansi Division (NCR) Controller: manages VGLJ junction & Karnataka/GT express trunk lines (5 trains).',
      is_locked: false,
    },
    {
      username: 'delhi.division',
      email: 'delhi.division@railpulse.in',
      name: 'Delhi Division Controller',
      role: 'DIVISION_CONTROLLER',
      zone_id: 'nr',
      zone_name: 'Northern Railway',
      division_id: 'dli',
      division_name: 'Delhi Division',
      authorized_divisions: ['dli'],
      station_code: 'NDLS',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
      description: 'Delhi Division (NR) Controller: manages DLI / NDLS hub, platform sync & headway monitoring.',
      is_locked: false,
    },
    {
      username: 'ncr.zone',
      email: 'ncr.zone@railpulse.in',
      name: 'NCR Zone Controller',
      role: 'ZONE_CONTROLLER',
      zone_id: 'ncr',
      zone_name: 'North Central Railway',
      authorized_divisions: ['pryj', 'agc', 'jhs'],
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
      description: 'North Central Railway (NCR HQ: Prayagraj) Controller: oversees Prayagraj, Agra, and Jhansi divisions (16 trains).',
      is_locked: false,
    },
    {
      username: 'nr.zone',
      email: 'nr.zone@railpulse.in',
      name: 'NR Zone Controller',
      role: 'ZONE_CONTROLLER',
      zone_id: 'nr',
      zone_name: 'Northern Railway',
      authorized_divisions: ['dli', 'lko', 'umb'],
      avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=100&auto=format&fit=crop&q=80',
      description: 'Northern Railway (NR HQ: New Delhi) Controller: oversees Delhi, Lucknow, and Ambala divisions.',
      is_locked: false,
    },
    {
      username: 'admin',
      email: 'admin@railpulse.in',
      name: 'Vikramaditya Roy (Board Admin)',
      role: 'ADMIN',
      avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&auto=format&fit=crop&q=80',
      description: 'Super Admin: All Indian Railways Zones and Divisions authorized. Complete operational & ML fleet control.',
      is_locked: false,
    },
  ];

  useEffect(() => {
    setDemoUsers(DEMO_ACCOUNTS);
  }, []);

  const login = async (emailOrUsername: string, password?: string, roleOverride?: string) => {
    try {
      const res = await loginUser({
        username: emailOrUsername,
        email: emailOrUsername,
        password: password || 'Demo@123',
        role_override: roleOverride
      });
      if (res && res.user && res.token) {
        localStorage.removeItem('railpulse_logged_out');
        setUser(res.user);
        if (res.user.watchlist) {
          setWatchlist(res.user.watchlist);
          localStorage.setItem('railpulse_watchlist', JSON.stringify(res.user.watchlist));
        }
        localStorage.setItem('railpulse_token', res.token);
        localStorage.setItem('railpulse_user', JSON.stringify(res.user));
      }
    } catch (err: any) {
      console.error('Login error:', err);
      // Remove any stale tokens and rethrow so UI displays authentic error
      localStorage.removeItem('railpulse_token');
      localStorage.removeItem('railpulse_user');
      setUser(null);
      throw err;
    }
  };

  const loginAs = async (accountKey: string) => {
    const passwords: Record<string, string> = {
      'prayagraj.division': 'Demo@123',
      'delhi.division': 'Demo@123',
      'ncr.zone': 'Zone@123',
      'nr.zone': 'Zone@123',
      'admin': 'Demo@123',
      'admin@navra.in': 'Demo@123',
      'admin@railpulse.in': 'Demo@123',
      'passenger': 'Demo@123',
      'passenger@navra.in': 'Demo@123',
      'passenger@railpulse.in': 'Demo@123',
    };
    const pwd = passwords[accountKey] || 'Demo@123';
    await login(accountKey, pwd);
  };

  const register = async (data: any) => {
    const res = await registerUser(data);
    if (res && res.user) {
      setUser(res.user);
      localStorage.setItem('railpulse_token', res.token);
      localStorage.setItem('railpulse_user', JSON.stringify(res.user));
    }
  };

  const logout = () => {
    logoutUser().catch(() => {});
    setUser(null);
    localStorage.removeItem('railpulse_token');
    localStorage.removeItem('railpulse_user');
    localStorage.setItem('railpulse_logged_out', 'true');
  };

  const quickSwitchRole = async (targetRole: UserRole) => {
    const roleAccountMap: Record<string, string> = {
      PASSENGER: 'passenger',
      DIVISION_CONTROLLER: 'prayagraj.division',
      ZONE_CONTROLLER: 'ncr.zone',
      STATION_MASTER: 'stationmaster',
      DIVISION_STATION_MASTER: 'division_sm',
      ROUTE_SECTION_OPERATOR: 'operator.hdn2',
      SECTION_CONTROLLER: 'section_controller',
      ADMIN: 'admin',
    };
    const account = roleAccountMap[targetRole] || 'passenger';
    await loginAs(account);
  };

  const toggleWatchlist = async (trainId: string): Promise<boolean> => {
    let isPinned = false;
    try {
      const res = await toggleWatchlistAPI(trainId);
      if (res && res.watchlist) {
        setWatchlist(res.watchlist);
        localStorage.setItem('railpulse_watchlist', JSON.stringify(res.watchlist));
        isPinned = res.is_pinned;
      }
    } catch {
      // Local fallback
      setWatchlist((prev) => {
        const next = prev.includes(trainId) ? prev.filter((id) => id !== trainId) : [...prev, trainId];
        localStorage.setItem('railpulse_watchlist', JSON.stringify(next));
        isPinned = next.includes(trainId);
        return next;
      });
    }
    return isPinned;
  };

  const isWatchlisted = (trainId: string) => watchlist.includes(trainId);

  return (
    <AuthContext.Provider
      value={{
        user,
        role: user ? user.role : 'PASSENGER',
        isAuthenticated: !!user && user.role !== 'PASSENGER',
        watchlist,
        recentlyVisitedTrains,
        demoUsers,
        permissions,
        login,
        loginAs,
        register,
        logout,
        quickSwitchRole,
        toggleWatchlist,
        isWatchlisted,
        recordVisitedTrain,
        unreadAlertsCount,
        setUnreadAlertsCount,
        isWatchlistDrawerOpen,
        setIsWatchlistDrawerOpen,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
