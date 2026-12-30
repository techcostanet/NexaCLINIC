import { useState, useEffect } from 'react';

const MODULE_KEY = 'nexa_active_module';
const MODULE_USER_KEY = 'nexa_active_module_user';
const TAB_PREFIX = 'nexa_tab_';

export function clearPersistedNavigation() {
  try {
    if (typeof window === 'undefined' || !window.sessionStorage) return;
    const keysToRemove = [MODULE_KEY, MODULE_USER_KEY];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const k = window.sessionStorage.key(i);
      if (k && k.startsWith(TAB_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.sessionStorage.removeItem(k));
  } catch {
    // ignore storage errors
  }
}

export function usePersistedTab(moduleKey, defaultTab, allowedTabs = null) {
  const storageKey = `${TAB_PREFIX}${moduleKey}`;

  const [activeTab, setActiveTab] = useState(() => {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) return defaultTab;
      const saved = window.sessionStorage.getItem(storageKey);
      if (!saved) return defaultTab;
      if (Array.isArray(allowedTabs) && allowedTabs.length > 0 && !allowedTabs.includes(saved)) {
        return defaultTab;
      }
      return saved;
    } catch {
      return defaultTab;
    }
  });

  useEffect(() => {
    try {
      if (typeof window === 'undefined' || !window.sessionStorage) return;
      if (activeTab !== undefined && activeTab !== null && activeTab !== '') {
        window.sessionStorage.setItem(storageKey, String(activeTab));
      }
    } catch {
      // ignore storage errors
    }
  }, [storageKey, activeTab]);

  return [activeTab, setActiveTab];
}

