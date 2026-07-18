import { useState, useEffect, useRef } from 'react'
import './App.css'
import { calculatePriorityScore, knapsack01, knapsackActivities } from './utils/optimizer'
import { playTapSound, playSuccessChime, playAlertSound } from './utils/sounds'
import quickSnapLogo from './assets/QuickSnap.png'

// Life Wheel Categories Metadata
const CATEGORIES = {
  mind: { key: 'mind', label: 'Mind', emoji: '🧠', color: '#8b5cf6', defaultSuggestions: ['Meditation', 'Deep Breathing', 'Read a Book'] },
  health: { key: 'health', label: 'Health', emoji: '💪', color: '#ef4444', defaultSuggestions: ['Gym Session', 'Morning Walk', 'Quick Stretching'] },
  relationships: { key: 'relationships', label: 'Relationships', emoji: '❤️', color: '#ec4899', defaultSuggestions: ['Dinner with Parents', 'Call a Friend', 'Help a Neighbor'] },
  career: { key: 'career', label: 'Career', emoji: '💼', color: '#f59e0b', defaultSuggestions: ['Plan Next Week', 'Review Projects', 'Clear Inbox'] },
  finance: { key: 'finance', label: 'Finance', emoji: '💰', color: '#10b981', defaultSuggestions: ['Review Budget', 'Update Expenses', 'Invest Savings'] },
  growth: { key: 'growth', label: 'Growth', emoji: '🌱', color: '#3b82f6', defaultSuggestions: ['Read a Book', 'Learn a New Skill', 'Write in Journal'] },
  spirituality: { key: 'spirituality', label: 'Spirituality', emoji: '🕉', color: '#a855f7', defaultSuggestions: ['Meditation', 'Quiet Contemplation', 'Gratitude Listing'] },
  recreation: { key: 'recreation', label: 'Recreation', emoji: '🎉', color: '#f97316', defaultSuggestions: ['Watch a Comedy Show', 'Play a Video Game', 'Work on a Hobby'] }
};

// Predefined emotions for Quick Snap
const EMOTIONS = [
  { emoji: '🤩', label: 'Impulsive/Excited' },
  { emoji: '🤔', label: 'Rational/Reflecting' },
  { emoji: '😩', label: 'Urgent/Desperate' },
  { emoji: '🧘', label: 'Calm/Mindful' }
];

// Activity Presets for Quick Logging
const PRESET_ACTIVITIES = [
  { name: 'Gym Session', categories: ['health', 'mind'], duration: 60, energy: 8, mood: '💪', note: 'Weights & Cardio' },
  { name: 'Morning Walk', categories: ['health', 'mind'], duration: 30, energy: 5, mood: '🧘', note: 'Fresh air outdoor walk' },
  { name: 'Meditation', categories: ['mind', 'spirituality'], duration: 15, energy: 7, mood: '🧘', note: 'Mindful breathing session' },
  { name: 'Read a Book', categories: ['mind', 'growth'], duration: 45, energy: 6, mood: '🌱', note: 'Reading development literature' },
  { name: 'Dinner with Parents', categories: ['relationships'], duration: 90, energy: 8, mood: '❤️', note: 'Spending quality family time' },
  { name: 'Quick Stretching', categories: ['health'], duration: 10, energy: 3, mood: '💪', note: 'Quick muscle activation' },
  { name: 'Deep Breathing', categories: ['mind', 'spirituality'], duration: 5, energy: 4, mood: '🧘', note: 'Box breathing exercises' },
  { name: 'Review Budget', categories: ['finance'], duration: 20, energy: 5, mood: '💰', note: 'Monthly budget and expense check' },
  { name: 'Plan Next Week', categories: ['career', 'growth'], duration: 30, energy: 6, mood: '💼', note: 'Setting main OKRs' },
  { name: 'Watch a Comedy Show', categories: ['recreation'], duration: 60, energy: 7, mood: '🎉', note: 'Mindless entertainment recovery' },
  { name: 'Call a Friend', categories: ['relationships', 'recreation'], duration: 20, energy: 6, mood: '❤️', note: 'Catching up with old friend' },
  { name: 'Declutter Desk', categories: ['mind', 'growth'], duration: 15, energy: 5, mood: '💼', note: 'Clean workspace clean mind' }
];

// Format date and time
const formatDate = (date) => {
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const formatShortDate = (timestamp) => {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short'
  });
};

// Initial walkthrough dataset matching the user's specifications
const initialWalkthroughWishes = [
  {
    id: 'wish-car',
    name: 'Car',
    cost: 450000,
    category: 'recreation',
    status: 'active',
    logs: [
      { day: 1, emotion: '🤩', note: 'Saw a nice one on the road today' },
      { day: 22, emotion: '🤩', note: 'Car thought crosses your mind again while scrolling online' }
    ]
  },
  {
    id: 'wish-bike',
    name: 'Bike',
    cost: 150000,
    category: 'health',
    status: 'active',
    logs: [
      { day: 1, emotion: '🤩', note: 'Need a bike upgrade' },
      { day: 8, emotion: '🤩', note: 'Still want this' },
      { day: 15, emotion: '🤩', note: 'Saved a bit more this week' }
    ]
  },
  {
    id: 'wish-printer',
    name: 'Printer',
    cost: 15000,
    category: 'career',
    status: 'active',
    logs: [
      { day: 3, emotion: '🤔', note: 'Would be useful for home' }
    ]
  },
  {
    id: 'wish-books',
    name: 'Set of design books',
    cost: 3000,
    category: 'growth',
    status: 'active',
    logs: [
      { day: 17, emotion: '🧘', note: 'Pass by bookstore, spontaneous thought' }
    ]
  }
];

const initialWalkthroughActivities = [
  { id: 'act-1', name: 'Gym Session', categories: ['health', 'mind'], duration: 60, energy: 8, mood: '💪', day: 2, timestamp: Date.now() - 26 * 24 * 60 * 60 * 1000, note: 'Morning weights session' },
  { id: 'act-2', name: 'Meditation', categories: ['mind', 'spirituality'], duration: 15, energy: 7, mood: '🧘', day: 8, timestamp: Date.now() - 20 * 24 * 60 * 60 * 1000, note: 'Quiet breathing exercises' },
  { id: 'act-3', name: 'Dinner with Parents', categories: ['relationships'], duration: 90, energy: 9, mood: '❤️', day: 15, timestamp: Date.now() - 13 * 24 * 60 * 60 * 1000, note: 'Good home-cooked food and conversations' },
  { id: 'act-4', name: 'Read Book', categories: ['mind', 'growth'], duration: 30, energy: 6, mood: '🌱', day: 22, timestamp: Date.now() - 6 * 24 * 60 * 60 * 1000, note: 'Read 20 pages on architecture designs' },
  { id: 'act-5', name: 'Invested ₹500', categories: ['finance'], duration: 10, energy: 8, mood: '💰', day: 25, timestamp: Date.now() - 3 * 24 * 60 * 60 * 1000, note: 'SIP regular mutual fund investment' },
];

function App() {
  // --- Persistent State ---
  const [wishes, setWishes] = useState(() => {
    const saved = localStorage.getItem('quicksnap_wishes');
    return saved ? JSON.parse(saved) : [];
  });

  const [activities, setActivities] = useState(() => {
    const saved = localStorage.getItem('quicksnap_activities');
    return saved ? JSON.parse(saved) : initialWalkthroughActivities;
  });

  const [currentDay, setCurrentDay] = useState(() => {
    const saved = localStorage.getItem('quicksnap_current_day');
    return saved ? Number(saved) : Date.now();
  });

  const [budget, setBudget] = useState(() => {
    const saved = localStorage.getItem('quicksnap_budget');
    return saved ? Number(saved) : 200000;
  });

  const [weightA, setWeightA] = useState(() => {
    const saved = localStorage.getItem('quicksnap_weight_a');
    return saved ? Number(saved) : 10;
  });

  const [weightB, setWeightB] = useState(() => {
    const saved = localStorage.getItem('quicksnap_weight_b');
    return saved ? Number(saved) : 1;
  });

  // --- Google Sheets Sync State ---
  const [sheetUrl, setSheetUrl] = useState(() => {
    return localStorage.getItem('quicksnap_sheet_url') || import.meta.env.VITE_SHEET_URL || '';
  });
  const [tempSheetUrl, setTempSheetUrl] = useState(sheetUrl);
  const [syncStatus, setSyncStatus] = useState('idle'); // idle, syncing, success, error
  const [syncMessage, setSyncMessage] = useState('');
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const initialPullDone = useRef(false);

  // --- UI State ---
  const [activeTab, setActiveTab] = useState('home'); // home, wishlist, balance, insights, generate, archive
  const [showAddModal, setShowAddModal] = useState(false);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [showAddActivityModal, setShowAddActivityModal] = useState(false);
  const [reminderTargetWish, setReminderTargetWish] = useState(null);
  const [expandedTimelines, setExpandedTimelines] = useState({});
  const [archiveSubTab, setArchiveSubTab] = useState('wishes'); // wishes, activities

  // --- Form States (Wishes) ---
  const [newWishName, setNewWishName] = useState('');
  const [newWishCost, setNewWishCost] = useState('');
  const [newWishNote, setNewWishNote] = useState('');
  const [newWishEmotion, setNewWishEmotion] = useState('🤩');
  const [newWishCategory, setNewWishCategory] = useState('recreation');

  const [reminderNote, setReminderNote] = useState('');
  const [reminderEmotion, setReminderEmotion] = useState('🤩');

  // --- Form States (Activities) ---
  const [newActivityName, setNewActivityName] = useState('');
  const [newActivityCategories, setNewActivityCategories] = useState([]);
  const [newActivityDuration, setNewActivityDuration] = useState(30);
  const [newActivityMood, setNewActivityMood] = useState('😊');
  const [newActivityEnergy, setNewActivityEnergy] = useState(7);
  const [newActivityNote, setNewActivityNote] = useState('');

  // --- Optimization Constraints ---
  const [generateTime, setGenerateTime] = useState(120); // available time in minutes (default 2 hours)
  const [optimizeTriggered, setOptimizeTriggered] = useState(false);

  // --- LocalStorage Sync ---
  useEffect(() => {
    localStorage.setItem('quicksnap_wishes', JSON.stringify(wishes));
  }, [wishes]);

  useEffect(() => {
    localStorage.setItem('quicksnap_activities', JSON.stringify(activities));
  }, [activities]);

  useEffect(() => {
    localStorage.setItem('quicksnap_current_day', currentDay.toString());
  }, [currentDay]);

  useEffect(() => {
    localStorage.setItem('quicksnap_budget', budget.toString());
  }, [budget]);

  useEffect(() => {
    localStorage.setItem('quicksnap_weight_a', weightA.toString());
  }, [weightA]);

  useEffect(() => {
    localStorage.setItem('quicksnap_weight_b', weightB.toString());
  }, [weightB]);

  useEffect(() => {
    localStorage.setItem('quicksnap_sheet_url', sheetUrl);
    setTempSheetUrl(sheetUrl);
  }, [sheetUrl]);

  // --- Google Sheets HTTP Handlers ---
  const pushToGoogleSheets = async (wishesToSync, activitiesToSync, url) => {
    if (!url) return;
    setSyncStatus('syncing');
    setSyncMessage('Uploading data to Google Sheets...');
    try {
      const payload = {
        wishes: wishesToSync,
        activities: activitiesToSync
      };
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (result.status === 'success') {
        setSyncStatus('success');
        setSyncMessage('Synced successfully to Google Sheets!');
        setTimeout(() => setSyncStatus('idle'), 3000);
      } else {
        throw new Error(result.message || 'Apps Script execution failed.');
      }
    } catch (error) {
      console.error(error);
      setSyncStatus('error');
      setSyncMessage('Sync failed: ' + error.message);
    }
  };

  const pullFromGoogleSheets = async (url) => {
    if (!url) return;
    setSyncStatus('syncing');
    setSyncMessage('Fetching data from Google Sheets...');
    try {
      const response = await fetch(url);
      const data = await response.json();
      if (Array.isArray(data)) {
        // Fallback for old Apps Script version returning plain wishes array
        setWishes(data);
        setSyncStatus('success');
        setSyncMessage('Loaded wishes successfully!');
        setTimeout(() => setSyncStatus('idle'), 3000);
        playSuccessChime();
      } else if (data && typeof data === 'object') {
        // New dual-sheet format returning { wishes, activities }
        if (Array.isArray(data.wishes)) setWishes(data.wishes);
        if (Array.isArray(data.activities)) setActivities(data.activities);
        setSyncStatus('success');
        setSyncMessage('Loaded wishes and activities successfully!');
        setTimeout(() => setSyncStatus('idle'), 3000);
        playSuccessChime();
      } else {
        throw new Error('Returned data is not in a valid sync format.');
      }
    } catch (error) {
      console.error(error);
      setSyncStatus('error');
      setSyncMessage('Pull failed: ' + error.message);
      playAlertSound();
    } finally {
      initialPullDone.current = true;
    }
  };

  // --- Auto-Pull from Google Sheets on Mount ---
  useEffect(() => {
    if (sheetUrl && !initialPullDone.current) {
      pullFromGoogleSheets(sheetUrl);
    } else if (!sheetUrl) {
      initialPullDone.current = true;
    }
  }, [sheetUrl]);

  // --- Auto Sync Effect (Debounced) ---
  useEffect(() => {
    if (sheetUrl && initialPullDone.current) {
      const timer = setTimeout(() => {
        pushToGoogleSheets(wishes, activities, sheetUrl);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [wishes, activities, sheetUrl]);

  // --- Helper: Format Currency in INR ---
  const formatINR = (value) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(value);
  };

  // --- Helper: Reset walkthrough data ---
  const handleResetWalkthrough = () => {
    playTapSound();
    setWishes(initialWalkthroughWishes);
    setActivities(initialWalkthroughActivities);
    setCurrentDay(28);
    setBudget(200000);
    setWeightA(10);
    setWeightB(1);
    setOptimizeTriggered(false);
    setSyncStatus('idle');
    setSyncMessage('');
  };

  // --- Life Battery & Decay Core Logic ---
  const calculateBatteries = (activitiesList, refDay) => {
    const isRealTime = refDay > 10000000;
    const decayRate = 8; // 8% drop per day of inactivity
    const initialLevel = 75; // Baseline starting charge

    const batteries = {};
    Object.keys(CATEGORIES).forEach(key => {
      batteries[key] = initialLevel;
    });

    if (isRealTime) {
      // Real-time calculation over the last 14 days
      const days = [];
      const now = new Date();
      for (let i = 14; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(now.getDate() - i);
        days.push(d.toISOString().split('T')[0]); // YYYY-MM-DD
      }

      const activitiesByDate = {};
      activitiesList.forEach(act => {
        if (act.timestamp) {
          const dateStr = new Date(act.timestamp).toISOString().split('T')[0];
          if (!activitiesByDate[dateStr]) activitiesByDate[dateStr] = [];
          activitiesByDate[dateStr].push(act);
        }
      });

      days.forEach(dateStr => {
        Object.keys(CATEGORIES).forEach(key => {
          batteries[key] = Math.max(10, batteries[key] - decayRate);
        });

        const dayActs = activitiesByDate[dateStr] || [];
        dayActs.forEach(act => {
          const charge = 15 + (Number(act.duration) || 0) * 0.4;
          (act.categories || []).forEach(cat => {
            if (batteries[cat] !== undefined) {
              batteries[cat] = Math.min(100, batteries[cat] + charge);
            }
          });
        });
      });

    } else {
      // Simulated day calculation from Day 1 to currentDay
      const maxSimDay = Math.max(1, refDay);
      
      const activitiesBySimDay = {};
      activitiesList.forEach(act => {
        const d = Number(act.day) || 1;
        if (!activitiesBySimDay[d]) activitiesBySimDay[d] = [];
        activitiesBySimDay[d].push(act);
      });

      for (let d = 1; d <= maxSimDay; d++) {
        Object.keys(CATEGORIES).forEach(key => {
          batteries[key] = Math.max(10, batteries[key] - decayRate);
        });

        const dayActs = activitiesBySimDay[d] || [];
        dayActs.forEach(act => {
          const charge = 15 + (Number(act.duration) || 0) * 0.4;
          (act.categories || []).forEach(cat => {
            if (batteries[cat] !== undefined) {
              batteries[cat] = Math.min(100, batteries[cat] + charge);
            }
          });
        });
      }
    }

    return batteries;
  };

  const currentBatteries = calculateBatteries(activities, currentDay);

  // --- Helper: Map Battery Percentage to Status Label ---
  const getBatteryStatusLabel = (level) => {
    if (level >= 90) return 'Excellent ⚡';
    if (level >= 70) return 'Good 🟢';
    if (level >= 50) return 'Growing 🌱';
    if (level >= 30) return 'Low Energy ⚠️';
    return 'Needs Attention 🚨';
  };

  // --- Helper: Get Battery Color ---
  const getBatteryColor = (level) => {
    if (level >= 75) return '#10b981'; // Green
    if (level >= 40) return '#f59e0b'; // Amber
    return '#ef4444'; // Red
  };

  // --- Helper: Calculate Streaks ---
  const calculateStreak = (activitiesList, refDay, categoryKey = null) => {
    const isRealTime = refDay > 10000000;
    
    if (isRealTime) {
      const now = new Date();
      let streak = 0;
      let checkDate = new Date(now);
      
      while (true) {
        const dateStr = checkDate.toISOString().split('T')[0];
        const dayHasActivity = activitiesList.some(act => {
          if (!act.timestamp) return false;
          const actDateStr = new Date(act.timestamp).toISOString().split('T')[0];
          if (actDateStr !== dateStr) return false;
          return categoryKey ? act.categories?.includes(categoryKey) : true;
        });

        if (dayHasActivity) {
          streak++;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          // If checking today and there's no activity, keep checking yesterday before breaking
          if (streak === 0 && checkDate.toDateString() === now.toDateString()) {
            checkDate.setDate(checkDate.getDate() - 1);
            continue;
          }
          break;
        }
      }
      return streak;
    } else {
      // Simulated Day streak
      let streak = 0;
      let checkDay = refDay;
      
      while (checkDay > 0) {
        const dayHasActivity = activitiesList.some(act => {
          if (Number(act.day) !== checkDay) return false;
          return categoryKey ? act.categories?.includes(categoryKey) : true;
        });

        if (dayHasActivity) {
          streak++;
          checkDay--;
        } else {
          if (streak === 0 && checkDay === refDay) {
            checkDay--;
            continue;
          }
          break;
        }
      }
      return streak;
    }
  };

  // Overall Max Streak
  const overallStreak = calculateStreak(activities, currentDay);

  // Check if activity logged today for today's checkboxes
  const isLoggedToday = (catKey) => {
    const isRealTime = currentDay > 10000000;
    if (isRealTime) {
      const todayStr = new Date().toISOString().split('T')[0];
      return activities.some(act => {
        if (!act.timestamp) return false;
        const actStr = new Date(act.timestamp).toISOString().split('T')[0];
        return actStr === todayStr && act.categories?.includes(catKey);
      });
    } else {
      return activities.some(act => Number(act.day) === currentDay && act.categories?.includes(catKey));
    }
  };

  // --- Dynamic Rules-based Recommendations ---
  const getDailyRecommendation = () => {
    // Find lowest battery
    let lowestCat = 'health';
    let lowestLevel = 100;
    Object.keys(CATEGORIES).forEach(key => {
      if (currentBatteries[key] < lowestLevel) {
        lowestLevel = currentBatteries[key];
        lowestCat = key;
      }
    });

    if (lowestLevel >= 80) {
      return {
        category: null,
        message: 'Amazing job! All your life batteries are highly charged. Keep up this excellent routine!',
        duration: 0
      };
    }

    const recs = {
      mind: 'Take a break: do a 10-minute deep breathing exercise or step away from all electronic screens for an hour.',
      health: 'Movement recovery: go for a quick 20-minute stretching session or a brisk walks around your block.',
      relationships: 'Social connection: reach out to a close friend, write a thank you message, or call a family member.',
      career: 'Refocus energy: clear out cluttered files, plan your top 3 objectives for tomorrow, or write a summary notes.',
      finance: 'Wealth review: update your budget log, cancel one unused subscription, or look over your weekly limits.',
      growth: 'Curiosity feed: read 10 pages of a book, listen to an educational podcast episode, or write in a journal.',
      spirituality: 'Inner calm: try a 10-minute quiet mindfulness meditation, practice box breathing, or list 3 things you are grateful for.',
      recreation: 'Unwind completely: dedicate 30 minutes to a fun hobby, watch a comedy clip, or play a casual video game.'
    };

    return {
      category: lowestCat,
      message: recs[lowestCat] || 'Try logging a quick recovery activity to balance your life wheel.',
      duration: 20
    };
  };

  const dailyRec = getDailyRecommendation();

  // --- Process wishes for current active day ---
  const processedWishes = wishes
    .map(wish => {
      const activeLogs = wish.logs.filter(log => {
        if (currentDay <= 10000000) {
          if (log.day !== undefined && typeof log.day === 'number') {
            return log.day <= currentDay;
          }
          return log.timestamp <= Date.now();
        } else {
          return true;
        }
      });
      if (activeLogs.length === 0) return null;

      const sortedLogs = [...activeLogs].sort((a, b) => {
        const timeA = a.timestamp || a.day;
        const timeB = b.timestamp || b.day;
        return timeB - timeA;
      });

      const firstLoggedDay = Math.min(...activeLogs.map(l => {
        if (currentDay <= 10000000 && l.day !== undefined) {
          return l.day;
        }
        return l.timestamp || l.day;
      }));
      const repetitionCount = activeLogs.length;
      
      const itemWithReps = {
        ...wish,
        repetitionCount,
        firstLoggedDay,
        activeLogs: sortedLogs
      };

      const score = calculatePriorityScore(itemWithReps, currentDay, weightA, weightB, currentBatteries);

      return {
        ...itemWithReps,
        score
      };
    })
    .filter(Boolean);

  const activeWishes = processedWishes.filter(w => !w.status || w.status === 'active').sort((a, b) => b.score - a.score);
  const archivedWishes = processedWishes.filter(w => w.status === 'archived').sort((a, b) => b.id - a.id);

  // --- Add a new wish ---
  const handleCreateWish = (e) => {
    e.preventDefault();
    if (!newWishName || !newWishCost) {
      playAlertSound();
      return;
    }

    const isRealTime = currentDay > 10000000;
    const newWish = {
      id: 'wish-' + Date.now(),
      name: newWishName,
      cost: Number(newWishCost),
      category: newWishCategory,
      status: 'active',
      logs: [
        {
          day: isRealTime ? formatDate(new Date()) : 1,
          timestamp: Date.now(),
          dateStr: isRealTime ? formatDate(new Date()) : `Day 1`,
          emotion: newWishEmotion,
          note: newWishNote || 'Logged initial need'
        }
      ]
    };

    setWishes(prev => [...prev, newWish]);
    playSuccessChime();
    
    setNewWishName('');
    setNewWishCost('');
    setNewWishNote('');
    setNewWishEmotion('🤩');
    setNewWishCategory('recreation');
    setShowAddModal(false);
  };

  // --- Mark Wish as Purchased / Completed ---
  const handlePurchaseWish = (id) => {
    playSuccessChime();
    const updated = wishes.map(w => {
      if (w.id === id) {
        return { ...w, status: 'archived', purchasedAt: Date.now() };
      }
      return w;
    });
    setWishes(updated);
  };

  // --- Delete wish ---
  const handleDeleteWish = (id) => {
    playAlertSound();
    setWishes(prev => prev.filter(w => w.id !== id));
  };

  // --- Log repeat reminder ---
  const handleOpenReminderModal = (wish) => {
    playTapSound();
    setReminderTargetWish(wish);
    setReminderEmotion('🤩');
    setReminderNote('');
    setShowReminderModal(true);
  };

  const handleCreateReminderLog = (e) => {
    e.preventDefault();
    if (!reminderTargetWish) return;

    const isRealTime = currentDay > 10000000;
    const updatedWishes = wishes.map(wish => {
      if (wish.id === reminderTargetWish.id) {
        return {
          ...wish,
          logs: [
            ...wish.logs,
            {
              day: isRealTime ? formatDate(new Date()) : currentDay,
              timestamp: Date.now(),
              dateStr: isRealTime ? formatDate(new Date()) : `Day ${currentDay}`,
              emotion: reminderEmotion,
              note: reminderNote || 'Still thinking about this'
            }
          ]
        };
      }
      return wish;
    });

    setWishes(updatedWishes);
    playSuccessChime();
    setShowReminderModal(false);
    setReminderTargetWish(null);
  };

  // --- Log Recovery Activity ---
  const handleOpenActivityModal = (preselectedCategory = null) => {
    playTapSound();
    setNewActivityName('');
    setNewActivityCategories(preselectedCategory ? [preselectedCategory] : []);
    setNewActivityDuration(30);
    setNewActivityMood('😊');
    setNewActivityEnergy(7);
    setNewActivityNote('');
    setShowAddActivityModal(true);
  };

  const handleCreateActivity = (e) => {
    e.preventDefault();
    if (!newActivityName || newActivityCategories.length === 0) {
      playAlertSound();
      return;
    }

    const isRealTime = currentDay > 10000000;
    const newAct = {
      id: 'act-' + Date.now(),
      name: newActivityName,
      categories: newActivityCategories,
      duration: Number(newActivityDuration),
      mood: newActivityMood,
      energy: Number(newActivityEnergy),
      day: isRealTime ? 0 : currentDay,
      timestamp: Date.now(),
      note: newActivityNote || 'Logged recovery activity'
    };

    setActivities(prev => [newAct, ...prev]);
    playSuccessChime();
    setShowAddActivityModal(false);
  };

  const handleDeleteActivity = (id) => {
    playAlertSound();
    setActivities(prev => prev.filter(a => a.id !== id));
  };

  const handleQuickLogPreset = (preset) => {
    playSuccessChime();
    const isRealTime = currentDay > 10000000;
    const newAct = {
      id: 'act-' + Date.now(),
      name: preset.name,
      categories: preset.categories,
      duration: preset.duration,
      mood: preset.mood,
      energy: preset.energy,
      day: isRealTime ? 0 : currentDay,
      timestamp: Date.now(),
      note: preset.note || 'Logged preset'
    };
    setActivities(prev => [newAct, ...prev]);
  };

  // --- Optimization engine ---
  const recommendedWishes = knapsack01(activeWishes, currentDay, budget, weightA, weightB, currentBatteries);
  const recommendedWishesIds = new Set(recommendedWishes.map(w => w.id));

  // Combine historical + presets for optimizer recommendation pool
  const allSuggestedActivities = [
    ...activities,
    ...PRESET_ACTIVITIES.map((p, idx) => ({ id: `preset-${idx}`, ...p, timestamp: 0 }))
  ];
  const recommendedActivities = knapsackActivities(allSuggestedActivities, currentBatteries, generateTime);

  const totalCost = recommendedWishes.reduce((sum, w) => sum + w.cost, 0);
  const totalScore = recommendedWishes.reduce((sum, w) => sum + w.score, 0);
  const remainingBudget = budget - totalCost;

  const totalActTime = recommendedActivities.reduce((sum, a) => sum + a.duration, 0);
  const totalActScore = recommendedActivities.reduce((sum, a) => sum + (a.score || 0), 0);
  const remainingTime = generateTime - totalActTime;

  // --- Expand timeline togglers ---
  const toggleTimeline = (id) => {
    playTapSound();
    setExpandedTimelines(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // --- Emotion Stats ---
  const emotionCounts = {};
  processedWishes.forEach(wish => {
    wish.activeLogs.forEach(log => {
      emotionCounts[log.emotion] = (emotionCounts[log.emotion] || 0) + 1;
    });
  });

  // --- SVG Radar Wheel Render ---
  const renderBalanceWheel = () => {
    const size = 320;
    const center = size / 2;
    const r = 100;
    const keys = Object.keys(CATEGORIES);
    
    const points = [];
    const axesLines = [];
    const textLabels = [];
    const concentric = [25, 50, 75, 100];
    
    keys.forEach((key, i) => {
      const angle = (i * 2 * Math.PI) / keys.length - Math.PI / 2;
      const battery = currentBatteries[key] || 0;
      const valR = (battery / 100) * r;
      
      const px = center + valR * Math.cos(angle);
      const py = center + valR * Math.sin(angle);
      points.push(`${px},${py}`);
      
      const ax = center + r * Math.cos(angle);
      const ay = center + r * Math.sin(angle);
      axesLines.push({ x1: center, y1: center, x2: ax, y2: ay, color: CATEGORIES[key].color });
      
      const lx = center + (r + 26) * Math.cos(angle);
      const ly = center + (r + 20) * Math.sin(angle);
      textLabels.push({ x: lx, y: ly, emoji: CATEGORIES[key].emoji, label: CATEGORIES[key].label });
    });

    return (
      <svg width="100%" height="320" viewBox={`0 0 ${size} ${size}`} className="balance-wheel-svg">
        {/* Grids */}
        {concentric.map(c => (
          <circle
            key={c}
            cx={center}
            cy={center}
            r={(c / 100) * r}
            fill="none"
            stroke="rgba(148, 163, 184, 0.2)"
            strokeWidth="1.5"
            strokeDasharray={c === 100 ? "0" : "3 3"}
          />
        ))}
        
        {/* Axis lines */}
        {axesLines.map((line, idx) => (
          <line
            key={idx}
            x1={line.x1}
            y1={line.y1}
            x2={line.x2}
            y2={line.y2}
            stroke="rgba(148, 163, 184, 0.4)"
            strokeWidth="1.2"
          />
        ))}
        
        {/* Radar Fill Area */}
        {points.length > 0 && (
          <polygon
            points={points.join(' ')}
            fill="rgba(37, 99, 235, 0.2)"
            stroke="var(--primary)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
        )}

        {/* Data points */}
        {keys.map((key, i) => {
          const angle = (i * 2 * Math.PI) / keys.length - Math.PI / 2;
          const battery = currentBatteries[key] || 0;
          const valR = (battery / 100) * r;
          const px = center + valR * Math.cos(angle);
          const py = center + valR * Math.sin(angle);
          return (
            <circle
              key={key}
              cx={px}
              cy={py}
              r="4.5"
              fill={CATEGORIES[key].color}
              stroke="#ffffff"
              strokeWidth="1.5"
            />
          );
        })}
        
        {/* Labels */}
        {textLabels.map((lbl, idx) => (
          <g key={idx}>
            <text
              x={lbl.x}
              y={lbl.y}
              textAnchor="middle"
              dominantBaseline="middle"
              style={{ fontSize: '11px', fontWeight: 'bold', fill: 'var(--text-main)', fontFamily: 'var(--font-sans)' }}
            >
              {lbl.emoji} {lbl.label}
            </text>
          </g>
        ))}
      </svg>
    );
  };

  return (
    <div className="quicksnap-root">
      
      {/* HEADER */}
      <header className="app-header">
        <div className="brand">
          <img src={quickSnapLogo} className="brand-logo" alt="Quick Snap Logo" />
          <h1>QuickSnap <span className="os-badge">Life OS</span></h1>
        </div>
        
        <div className="header-actions">
          {/* Main Tab Navigation */}
          <nav className="tab-navigation">
            <button className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`} onClick={() => { playTapSound(); setActiveTab('home'); }}>
              🏠 Home
            </button>
            <button className={`nav-tab ${activeTab === 'wishlist' ? 'active' : ''}`} onClick={() => { playTapSound(); setActiveTab('wishlist'); }}>
              📋 QuickSnap
            </button>
            <button className={`nav-tab ${activeTab === 'balance' ? 'active' : ''}`} onClick={() => { playTapSound(); setActiveTab('balance'); }}>
              ⚖️ Balance
            </button>
            <button className={`nav-tab ${activeTab === 'insights' ? 'active' : ''}`} onClick={() => { playTapSound(); setActiveTab('insights'); }}>
              📊 Insights
            </button>
            <button className={`nav-tab ${activeTab === 'generate' ? 'active' : ''}`} onClick={() => { playTapSound(); setActiveTab('generate'); }}>
              ⚡ Generate
            </button>
            <button className={`nav-tab ${activeTab === 'archive' ? 'active' : ''}`} onClick={() => { playTapSound(); setActiveTab('archive'); }}>
              📁 Archive
            </button>
          </nav>

          {/* Settings / Reset */}
          <div className="sync-settings-actions">
            {sheetUrl && (
              <span 
                className={`sync-cloud-badge ${syncStatus}`} 
                title={syncMessage || 'Connected to Google Sheets - Click to Pull'}
                onClick={() => { playTapSound(); pullFromGoogleSheets(sheetUrl); }}
              >
                {syncStatus === 'syncing' ? '⏳' : syncStatus === 'success' ? '🟢' : syncStatus === 'error' ? '🔴' : '☁️'}
              </span>
            )}
            <button className="btn-settings" onClick={() => { playTapSound(); setShowSettingsModal(true); }}>
              ⚙️ Settings
            </button>
          </div>
        </div>
      </header>

      {/* DAY/TIME SIMULATOR SANDBOX WIDGET */}
      <section className="sim-sandbox">
        <div className="sim-header">
          <div className="sim-title">
            <span>⚙️ Simulation Control Sandbox</span>
          </div>
          <div className="sim-actions">
            <button 
              className={`btn-sim-reset ${currentDay > 10000000 ? 'active' : ''}`}
              onClick={() => { playTapSound(); setCurrentDay(Date.now()); }}
            >
              🕒 Real Time
            </button>
            <button className="btn-sim-reset" onClick={handleResetWalkthrough}>
              🔄 Reset Walkthrough
            </button>
          </div>
        </div>
        
        <div className="sim-slider-container">
          <label style={{ fontSize: '12px', fontWeight: '700', color: 'var(--text-muted)' }}>
            Simulated Timeline Day:
          </label>
          <input 
            type="range" 
            min="1" 
            max="30" 
            value={currentDay <= 10000000 ? currentDay : 28} 
            onChange={(e) => { 
              playTapSound(); 
              setCurrentDay(Number(e.target.value)); 
            }}
            className="sim-slider"
          />
          <div className="sim-day-badge">
            {currentDay <= 10000000 ? `Day ${currentDay}` : 'Real Time 🕒'}
          </div>
        </div>

        <div className="walkthrough-hotspots">
          <span style={{ fontSize: '11px', color: 'var(--text-dark)', fontWeight: '600' }}>Jump to walkthrough snapshots:</span>
          <button className={`hotspot-btn ${currentDay === 1 ? 'active' : ''}`} onClick={() => { playTapSound(); setCurrentDay(1); }}>Day 1: Car & Bike snapped</button>
          <button className={`hotspot-btn ${currentDay === 15 ? 'active' : ''}`} onClick={() => { playTapSound(); setCurrentDay(15); }}>Day 15: Repetitions logged</button>
          <button className={`hotspot-btn ${currentDay === 28 ? 'active' : ''}`} onClick={() => { playTapSound(); setCurrentDay(28); }}>Day 28: Ready to optimize</button>
        </div>
      </section>

      {/* -------------------- HOME TAB -------------------- */}
      {activeTab === 'home' && (
        <div className="home-tab-content">
          <div className="welcome-banner">
            <h2>Welcome to your Personal Life Dashboard</h2>
            <p>Track your recovery, manage your desires, and discover key activities to balance your mind and body.</p>
          </div>

          <div className="home-grid">
            {/* Left Column: Batteries */}
            <div className="home-panel">
              <div className="panel-header">
                <h3>🔋 Personal Life Batteries</h3>
                <span className="overall-streak">Habit Streak: <strong>{overallStreak} Days 🔥</strong></span>
              </div>
              <p className="panel-desc">Keep your batteries charged. Neglect causes aspect decay (-8% per day).</p>
              
              <div className="battery-grid">
                {Object.keys(CATEGORIES).map(key => {
                  const cat = CATEGORIES[key];
                  const level = currentBatteries[key] || 0;
                  const label = getBatteryStatusLabel(level);
                  const color = getBatteryColor(level);

                  return (
                    <div key={key} className="battery-card" style={{ borderLeft: `4px solid ${cat.color}` }}>
                      <div className="battery-info">
                        <span className="battery-emoji">{cat.emoji}</span>
                        <div>
                          <div className="battery-name">{cat.label}</div>
                          <div className="battery-label">{label}</div>
                        </div>
                      </div>
                      
                      <div className="battery-visual-container">
                        <div className="battery-cap"></div>
                        <div className="battery-body">
                          <div 
                            className="battery-fill" 
                            style={{ 
                              width: `${level}%`,
                              backgroundColor: color,
                              boxShadow: `0 0 10px ${color}80`
                            }}
                          ></div>
                          <span className="battery-pct">{level}%</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Column: Daily checklist & suggestion */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* Checklist */}
              <div className="home-panel card-checklist">
                <h3> Today's Balance Checklist</h3>
                <p className="panel-desc">Have you invested in these recovery areas today?</p>
                
                <div className="checklist-list">
                  {Object.keys(CATEGORIES).map(key => {
                    const cat = CATEGORIES[key];
                    const checked = isLoggedToday(key);
                    return (
                      <div 
                        key={key} 
                        className={`checklist-item ${checked ? 'completed' : ''}`}
                        onClick={() => handleOpenActivityModal(key)}
                        title={`Click to log recovery in ${cat.label}`}
                      >
                        <span className="checkbox-icon">{checked ? '✓' : '○'}</span>
                        <span className="checklist-text">{cat.emoji} {cat.label}</span>
                        {!checked && <span className="add-quick-log">+ Log</span>}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Suggestions */}
              {dailyRec.category && (
                <div className="home-panel recommendation-panel" style={{ borderLeft: `5px solid ${CATEGORIES[dailyRec.category]?.color || '#cbd5e1'}` }}>
                  <div className="rec-header">
                    <span>💡 Recommendation</span>
                    <span className="rec-badge">{CATEGORIES[dailyRec.category]?.emoji} {CATEGORIES[dailyRec.category]?.label} Low</span>
                  </div>
                  <p className="rec-message">"{dailyRec.message}"</p>
                  <button className="btn-rec-action" onClick={() => handleOpenActivityModal(dailyRec.category)}>
                    Let's Recovery Log
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* -------------------- QUICKSNAP TAB (WISHLIST) -------------------- */}
      {activeTab === 'wishlist' && (
        <div className="dashboard-grid">
          <div className="wishlist-section">
            <div className="section-header">
              <h2 className="section-title">Active Snapped Wishes</h2>
              <button className="btn-add-wish" onClick={() => { playTapSound(); setShowAddModal(true); }}>
                <span>+</span> Snap New Wish
              </button>
            </div>

            <div className="wishes-list">
              {activeWishes.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📭</div>
                  <h3>No wishes logged yet.</h3>
                  <p>Click "Snap New Wish" to log a product or hobby need!</p>
                </div>
              ) : (
                activeWishes.map(wish => {
                  const isExpanded = !!expandedTimelines[wish.id];
                  const cat = CATEGORIES[wish.category];
                  
                  let daysHeld = 0;
                  const refDay = currentDay > 10000000 ? Date.now() : currentDay;
                  if (wish.firstLoggedDay > 10000000) {
                    const diffMs = Math.max(0, refDay - wish.firstLoggedDay);
                    daysHeld = Math.floor(diffMs / (1000 * 60 * 60 * 24));
                  } else {
                    if (currentDay > 10000000) {
                      daysHeld = 0;
                    } else {
                      daysHeld = Math.max(0, currentDay - wish.firstLoggedDay);
                    }
                  }
                  
                  return (
                    <div key={wish.id} className="wish-card">
                      <div className="wish-card-main">
                        <div className="wish-details">
                          <div className="wish-name">
                            {wish.name}
                            {cat && (
                              <span className="wish-category-badge" style={{ backgroundColor: `${cat.color}15`, color: cat.color }}>
                                {cat.emoji} {cat.label}
                              </span>
                            )}
                          </div>
                          <div className="wish-price">
                            {formatINR(wish.cost)}
                          </div>
                          
                          <div className="wish-meta">
                            <span className="meta-pill highlight">🔄 Reps: {wish.repetitionCount}</span>
                            <span className="meta-pill">📅 Held: {daysHeld}d</span>
                            <span className="meta-pill">⏳ Born: {wish.firstLoggedDay > 10000000 ? formatShortDate(wish.firstLoggedDay) : `Day ${wish.firstLoggedDay}`}</span>
                          </div>
                        </div>

                        <div className="wish-score-container">
                          <div className="wish-score-badge">
                            {wish.score}
                          </div>
                          <div className="wish-score-label">Priority Score</div>
                        </div>
                      </div>

                      {/* Emotion & Situation Timeline History */}
                      <div className="wish-timeline-section">
                        <button className="timeline-toggle" onClick={() => toggleTimeline(wish.id)}>
                          <span>{isExpanded ? '▼' : '▶'}</span>
                          <span>Logs & Emotion Diary ({wish.activeLogs.length})</span>
                        </button>
                        
                        {isExpanded && (
                          <div className="timeline-list">
                            {wish.activeLogs.map((log, index) => (
                              <div key={index} className="timeline-entry">
                                <div className="entry-header">
                                  <span className="entry-day">{log.dateStr || `Day ${log.day}`}</span>
                                  <span className="entry-emotion" title={EMOTIONS.find(e => e.emoji === log.emotion)?.label}>
                                    {log.emotion}
                                  </span>
                                </div>
                                <div className="entry-note">
                                  "{log.note}"
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Action buttons */}
                      <div className="wish-actions">
                        <button 
                          className="btn-purchase" 
                          onClick={() => handlePurchaseWish(wish.id)}
                          title="Mark this item as purchased"
                        >
                          🎉 Mark Purchased
                        </button>
                        <button 
                          className="btn-reminder" 
                          onClick={() => handleOpenReminderModal(wish)}
                        >
                          📢 Wish Reminder
                        </button>
                        <button 
                          className="btn-delete" 
                          onClick={() => handleDeleteWish(wish.id)}
                        >
                          🗑️ Delete
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="optimize-panel" style={{ borderStyle: 'dashed' }}>
              <h3 style={{ fontSize: '16px', color: 'var(--primary-light)' }}>QuickSnap Philosophy</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Instead of impulsive buying, snap your desires here first. Every repetition and day you wait increases the priority score.
              </p>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.6', marginTop: '8px' }}>
                Your desires are boosted if they improve an area of your life that has low energy right now. Connect wants to wellness.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- BALANCE TAB (RECOVERY TRACKER) -------------------- */}
      {activeTab === 'balance' && (
        <div className="dashboard-grid">
          <div className="balance-section">
            <div className="section-header">
              <h2 className="section-title">⚖️ Recovery Activities</h2>
              <button className="btn-add-activity" onClick={() => handleOpenActivityModal(null)}>
                + Log Recovery Activity
              </button>
            </div>

            <p className="panel-desc" style={{ marginBottom: '16px' }}>
              Like muscles need recovery, so does your mind. Track activities that recharge your energy levels.
            </p>

            <div className="activities-list">
              {activities.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">🧘</div>
                  <h3>No recovery activities logged yet.</h3>
                  <p>Log a gym session, walk, meditation, or family dinner below!</p>
                </div>
              ) : (
                activities.map(act => (
                  <div key={act.id} className="activity-card-item">
                    <div className="activity-main-info">
                      <div>
                        <div className="activity-name-row">
                          <span style={{ fontSize: '20px', marginRight: '8px' }}>{act.mood}</span>
                          <strong>{act.name}</strong>
                          <span className="activity-dur-badge">{act.duration} min</span>
                        </div>
                        <div className="activity-cats-row">
                          {(act.categories || []).map(catKey => {
                            const c = CATEGORIES[catKey];
                            return c ? (
                              <span key={catKey} className="act-cat-pill" style={{ backgroundColor: `${c.color}15`, color: c.color }}>
                                {c.emoji} {c.label}
                              </span>
                            ) : null;
                          })}
                        </div>
                        {act.note && <p className="activity-note">"{act.note}"</p>}
                      </div>
                      <div className="activity-energy">
                        <span className="energy-val">+{act.energy}</span>
                        <span className="energy-lbl">Energy Points</span>
                      </div>
                    </div>
                    
                    <div className="activity-footer">
                      <span className="activity-date">
                        {act.timestamp ? formatShortDate(act.timestamp) : `Day ${act.day}`}
                      </span>
                      <button className="btn-delete-act" onClick={() => handleDeleteActivity(act.id)}>
                        🗑️ Remove
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            {/* Quick Suggestions Presets */}
            <div className="optimize-panel">
              <h3 style={{ fontSize: '16px', color: 'var(--primary)' }}>⚡ Quick Presets Log</h3>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '10px' }}>
                Tap to instantly log common wellness recovery activities.
              </p>
              
              <div className="presets-grid">
                {PRESET_ACTIVITIES.slice(0, 8).map(preset => (
                  <button 
                    key={preset.name} 
                    className="preset-btn"
                    onClick={() => handleQuickLogPreset(preset)}
                  >
                    <span className="preset-emoji">{preset.mood}</span>
                    <div className="preset-details">
                      <span className="preset-name">{preset.name}</span>
                      <span className="preset-meta">{preset.duration}m | +{preset.energy}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- INSIGHTS TAB -------------------- */}
      {activeTab === 'insights' && (
        <div className="analytics-tab">
          <div className="welcome-banner">
            <h2>📊 OS Life Balance & Need Analytics</h2>
            <p>Observe the geometry of your life balance. Keep the wheel as round as possible to avoid burnout.</p>
          </div>

          <div className="insights-grid" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '24px' }}>
            
            {/* Radar Wheel */}
            <div className="chart-card radar-chart-panel" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
              <h3 className="chart-title">Life Balance Wheel Geometry</h3>
              <div style={{ width: '100%', maxWidth: '320px', margin: '0 auto' }}>
                {renderBalanceWheel()}
              </div>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)', textAlign: 'center', marginTop: '10px', width: '90%' }}>
                Each spoke represents a life category battery (0% at center, 100% at rim). A balanced life forms a large, even octagon.
              </p>
            </div>

            {/* Weekly Report Card */}
            <div className="chart-card">
              <h3 className="chart-title">Weekly Balanced Status Report</h3>
              <div className="weekly-ratings-list" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                {Object.keys(CATEGORIES).map(key => {
                  const cat = CATEGORIES[key];
                  const level = currentBatteries[key] || 0;
                  
                  // Star logic based on battery percentage
                  let stars = '★☆☆☆☆';
                  if (level >= 80) stars = '★★★★★';
                  else if (level >= 60) stars = '★★★★☆';
                  else if (level >= 40) stars = '★★★☆☆';
                  else if (level >= 20) stars = '★★☆☆☆';

                  const streak = calculateStreak(activities, currentDay, key);

                  return (
                    <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '18px' }}>{cat.emoji}</span>
                        <div>
                          <strong style={{ fontSize: '13px' }}>{cat.label}</strong>
                          <div style={{ fontSize: '11px', color: 'var(--text-dark)' }}>
                            Streak: {streak}d {streak > 0 ? '🔥' : ''}
                          </div>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'var(--warning)', letterSpacing: '2px' }}>{stars}</div>
                        <div style={{ fontSize: '11px', color: getBatteryColor(level), fontWeight: '700' }}>
                          {getBatteryStatusLabel(level).split(' ')[0]}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Bottom Row: Emotion analysis logs */}
          <div className="chart-row" style={{ marginTop: '24px' }}>
            <div className="chart-card">
              <h3 className="chart-title">Wish Priority Score Rankings</h3>
              <div className="bars-list">
                {activeWishes.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No active wishes logged.</p>
                ) : (
                  activeWishes.slice(0, 6).map(wish => {
                    const maxScore = Math.max(...activeWishes.map(w => w.score)) || 1;
                    const pct = (wish.score / maxScore) * 100;
                    return (
                      <div key={wish.id} className="bar-row">
                        <span className="bar-label">{wish.name}</span>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${pct}%` }}></div>
                        </div>
                        <span className="bar-value">{wish.score}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="chart-card">
              <h3 className="chart-title">Emotion trigger frequencies</h3>
              <div className="bars-list">
                {Object.keys(emotionCounts).length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No wish logs recorded.</p>
                ) : (
                  EMOTIONS.map(emotion => {
                    const count = emotionCounts[emotion.emoji] || 0;
                    const maxCount = Math.max(...EMOTIONS.map(e => emotionCounts[e.emoji] || 0)) || 1;
                    const pct = (count / maxCount) * 100;
                    return (
                      <div key={emotion.emoji} className="bar-row">
                        <span className="bar-label" style={{ width: '120px' }}>
                          <span style={{ fontSize: '14px', marginRight: '6px' }}>{emotion.emoji}</span>
                          {emotion.label.split('/')[0]}
                        </span>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ width: `${pct}%`, background: 'var(--accent)' }}></div>
                        </div>
                        <span className="bar-value">{count}</span>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* -------------------- GENERATE TAB -------------------- */}
      {activeTab === 'generate' && (
        <div className="dashboard-grid">
          
          {/* Inputs Panel */}
          <div className="optimize-panel">
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              ⚡ Intelligent Schedule Generator
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Maximize overall life energy. Enter your resources to calculate balanced purchases and wellness recovery actions.
            </p>

            <form onSubmit={(e) => { e.preventDefault(); playSuccessChime(); setOptimizeTriggered(true); }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              
              {/* Budget resource */}
              <div className="form-group">
                <label className="form-label">Available Purchase Budget Limit (₹)</label>
                <div className="input-with-currency">
                  <span className="currency-symbol">₹</span>
                  <input 
                    type="number"
                    value={budget}
                    onChange={(e) => setBudget(Number(e.target.value))}
                    className="form-input"
                    placeholder="Enter budget limit"
                    required
                  />
                </div>
              </div>

              {/* Time resource */}
              <div className="form-group">
                <label className="form-label">Available Recovery Time Today (Minutes)</label>
                <input 
                  type="number"
                  min="0"
                  max="480"
                  value={generateTime}
                  onChange={(e) => setGenerateTime(Number(e.target.value))}
                  className="form-input"
                  placeholder="e.g. 120"
                  required
                />
              </div>

              {/* Weight sliders */}
              <div className="form-group">
                <div style={{ display: 'flex', justifySelf: 'space-between', width: '100%' }}>
                  <label className="form-label" style={{ flexGrow: 1 }}>Reps Weight multiplier (A)</label>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--primary-light)' }}>{weightA}</span>
                </div>
                <input 
                  type="range"
                  min="0"
                  max="50"
                  value={weightA}
                  onChange={(e) => setWeightA(Number(e.target.value))}
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifySelf: 'space-between', width: '100%' }}>
                  <label className="form-label" style={{ flexGrow: 1 }}>Days Held Weight multiplier (B)</label>
                  <span style={{ fontSize: '12px', fontWeight: 'bold', color: 'var(--primary-light)' }}>{weightB}</span>
                </div>
                <input 
                  type="range"
                  min="0"
                  max="10"
                  value={weightB}
                  onChange={(e) => setWeightB(Number(e.target.value))}
                  style={{ accentColor: 'var(--primary)' }}
                />
              </div>

              <button type="submit" className="btn-generate">
                ⚙️ Run Dual Knapsack Optimizer
              </button>
            </form>
          </div>

          {/* Results Panel */}
          <div className="optimize-panel">
            <h2 className="section-title">Life OS Optimal Recommendations</h2>
            
            {!optimizeTriggered ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <span style={{ fontSize: '40px' }}>⚖️</span>
                <p style={{ marginTop: '12px', fontSize: '13px' }}>Click "Run Dual Knapsack Optimizer" to generate your balanced purchase and wellness recovery plan.</p>
              </div>
            ) : (
              <div className="results-container">
                
                {/* Resource Summary */}
                <div className="rec-summary-box">
                  <div className="summary-row">
                    <span>Purchases Budget:</span>
                    <span className="summary-val">{formatINR(totalCost)} / {formatINR(budget)}</span>
                  </div>
                  <div className="summary-row">
                    <span>Recovery Time:</span>
                    <span className="summary-val">{totalActTime} mins / {generateTime} mins</span>
                  </div>
                  <div className="summary-row">
                    <span>Balanced Value Score:</span>
                    <span className="summary-val" style={{ color: 'var(--accent)' }}>
                      {(totalScore + totalActScore).toFixed(0)} points
                    </span>
                  </div>
                </div>

                {/* Section 1: Life Recovery Plan (Sorted Ascending by Category Battery Level) */}
                <div className="results-header">🧘 Life Recovery Plan ({recommendedActivities.length})</div>
                <div className="recommendations-list" style={{ marginBottom: '24px' }}>
                  {recommendedActivities.length === 0 ? (
                    <div style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '13px', background: '#f8fafc', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                      No recovery activities fit within your current time setting. Adjust time resource to see suggestions.
                    </div>
                  ) : (
                    [...recommendedActivities]
                      .sort((a, b) => {
                        const minA = Math.min(...(a.categories || []).map(cat => currentBatteries[cat] || 100));
                        const minB = Math.min(...(b.categories || []).map(cat => currentBatteries[cat] || 100));
                        return minA - minB;
                      })
                      .map((act, index) => {
                        let lowestCat = act.categories?.[0];
                        let lowestVal = 100;
                        (act.categories || []).forEach(c => {
                          const val = currentBatteries[c] || 0;
                          if (val < lowestVal) {
                            lowestVal = val;
                            lowestCat = c;
                          }
                        });

                        return (
                          <div key={`rec-act-${index}`} className="rec-item selected" style={{ borderLeft: '4px solid #ef4444' }}>
                            <div className="rec-status">🧘</div>
                            <div className="rec-details">
                              <div className="rec-name">{act.name}</div>
                              <div className="rec-price" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '2px', fontSize: '11px' }}>
                                <span>⏱️ {act.duration} mins</span>
                                <span>|</span>
                                <span>Categories: {act.categories?.map(c => CATEGORIES[c]?.emoji + ' ' + CATEGORIES[c]?.label).join(', ')}</span>
                                {lowestCat && (
                                  <>
                                    <span>|</span>
                                    <span style={{ fontWeight: '700', color: getBatteryColor(lowestVal) }}>
                                      Lowest: {CATEGORIES[lowestCat]?.label} ({lowestVal}%)
                                    </span>
                                  </>
                                )}
                              </div>
                            </div>
                            <button 
                              className="btn-complete-quick-act"
                              onClick={() => {
                                playSuccessChime();
                                handleQuickLogPreset(act);
                              }}
                            >
                              ✓ Complete
                            </button>
                          </div>
                        );
                      })
                  )}
                </div>

                {/* Section 2: Optimal Purchase Decisions (Wishlist Knapsack) */}
                <div className="results-header">🛍️ Optimal Purchase Decisions</div>
                <div className="recommendations-list">
                  {activeWishes.length === 0 ? (
                    <div style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '13px', background: '#f8fafc', borderRadius: '10px', border: '1px solid var(--border-color)' }}>
                      No active wishes to evaluate.
                    </div>
                  ) : (
                    activeWishes.map(wish => {
                      const isSelected = recommendedWishesIds.has(wish.id);
                      const cat = CATEGORIES[wish.category];
                      return (
                        <div key={wish.id} className={`rec-item ${isSelected ? 'selected' : 'excluded'}`}>
                          <div className="rec-status">
                            {isSelected ? '🟢' : '🔴'}
                          </div>
                          <div className="rec-details">
                            <div className="rec-name">
                              {wish.name}
                              {cat && (
                                <span className="wish-category-badge" style={{ backgroundColor: `${cat.color}10`, color: cat.color, marginLeft: '6px', fontSize: '10px' }}>
                                  {cat.emoji} {cat.label}
                                </span>
                              )}
                            </div>
                            <div className="rec-price">
                              {formatINR(wish.cost)} | {wish.repetitionCount} reps
                            </div>
                          </div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div className="rec-score-badge">
                              Score: {wish.score}
                            </div>
                            {isSelected && (
                              <button 
                                className="btn-complete-quick-act"
                                onClick={() => handlePurchaseWish(wish.id)}
                              >
                                ✓ Buy
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                <p style={{ fontSize: '11px', color: 'var(--text-muted)', lineHeight: '1.4', marginTop: '12px' }}>
                  💡 <strong>Strategy</strong>: The algorithm allocates budget to wishes that align with your lowest life batteries, and recommends wellness activities that restore depleted aspects first.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* -------------------- ARCHIVE TAB -------------------- */}
      {activeTab === 'archive' && (
        <div className="analytics-tab">
          <div className="archive-navigation" style={{ display: 'flex', gap: '12px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px', marginBottom: '16px' }}>
            <button 
              className={`nav-tab ${archiveSubTab === 'wishes' ? 'active' : ''}`}
              onClick={() => setArchiveSubTab('wishes')}
              style={{ padding: '6px 12px', fontSize: '13px' }}
            >
              🛍️ Purchased Wishes ({archivedWishes.length})
            </button>
            <button 
              className={`nav-tab ${archiveSubTab === 'activities' ? 'active' : ''}`}
              onClick={() => setArchiveSubTab('activities')}
              style={{ padding: '6px 12px', fontSize: '13px' }}
            >
              🧘 Recovery History ({activities.length})
            </button>
          </div>

          {archiveSubTab === 'wishes' ? (
            <div className="archive-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {archivedWishes.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No purchased wishes archived yet.</p>
              ) : (
                archivedWishes.map(wish => (
                  <div key={wish.id} className="rec-item" style={{ opacity: 0.85 }}>
                    <div className="rec-status" style={{ color: 'var(--accent)' }}>✅</div>
                    <div className="rec-details">
                      <div className="rec-name" style={{ textDecoration: 'line-through' }}>{wish.name}</div>
                      <div className="rec-price">
                        Bought for {formatINR(wish.cost)} | Category: {CATEGORIES[wish.category]?.label || wish.category}
                      </div>
                    </div>
                    <span className="meta-pill highlight">Purchased</span>
                  </div>
                ))
              )}
            </div>
          ) : (
            <div className="archive-list" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {activities.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '24px', color: 'var(--text-muted)' }}>No recovery logs yet.</p>
              ) : (
                activities.map(act => (
                  <div key={act.id} className="rec-item">
                    <div className="rec-status">{act.mood}</div>
                    <div className="rec-details">
                      <div className="rec-name">{act.name}</div>
                      <div className="rec-price">
                        Recovered: {act.duration} min | +{act.energy} energy points
                      </div>
                      <span style={{ fontSize: '11px', color: 'var(--text-dark)' }}>
                        Categories: {act.categories?.map(k => CATEGORIES[k]?.label).join(', ')}
                      </span>
                    </div>
                    <span className="meta-pill">
                      {act.timestamp ? formatShortDate(act.timestamp) : `Day ${act.day}`}
                    </span>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* -------------------- MODALS -------------------- */}

      {/* MODAL 1: SNAP NEW WISH */}
      {showAddModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Snap New Wish</h3>
              <button className="btn-close-modal" onClick={() => { playTapSound(); setShowAddModal(false); }}>
                &times;
              </button>
            </div>
            
            <form onSubmit={handleCreateWish} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Wish/Product Name</label>
                <input 
                  type="text" 
                  value={newWishName}
                  onChange={(e) => setNewWishName(e.target.value)}
                  className="form-input"
                  placeholder="e.g. Mechanical Keyboard"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Price / Cost (₹)</label>
                <input 
                  type="number" 
                  value={newWishCost}
                  onChange={(e) => setNewWishCost(e.target.value)}
                  className="form-input"
                  placeholder="e.g. 8000"
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Life Wheel Category Connection</label>
                <select 
                  value={newWishCategory} 
                  onChange={(e) => setNewWishCategory(e.target.value)}
                  className="form-input"
                  style={{ cursor: 'pointer' }}
                >
                  {Object.keys(CATEGORIES).map(key => (
                    <option key={key} value={key}>
                      {CATEGORIES[key].emoji} {CATEGORIES[key].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label className="form-label">Current Emotion Mood</label>
                <div className="emotion-picker">
                  {EMOTIONS.map(emotion => (
                    <div 
                      key={emotion.emoji}
                      className={`emotion-option ${newWishEmotion === emotion.emoji ? 'selected' : ''}`}
                      onClick={() => { playTapSound(); setNewWishEmotion(emotion.emoji); }}
                    >
                      <span className="emotion-emoji">{emotion.emoji}</span>
                      <span className="emotion-label">{emotion.label.split('/')[0]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Situation/Notes</label>
                <textarea 
                  value={newWishNote}
                  onChange={(e) => setNewWishNote(e.target.value)}
                  className="form-input"
                  placeholder="Where are you? Why do you want this now?"
                  rows="3"
                  style={{ resize: 'none', fontFamily: 'inherit' }}
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => { playTapSound(); setShowAddModal(false); }}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Snap Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: LOG REMINDER OCCURRENCE */}
      {showReminderModal && reminderTargetWish && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">Record Wish Reminder</h3>
              <button className="btn-close-modal" onClick={() => { playTapSound(); setShowReminderModal(false); }}>
                &times;
              </button>
            </div>
            
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Documenting another occurrence of the need for **{reminderTargetWish.name}**.
            </p>

            <form onSubmit={handleCreateReminderLog} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Current Emotion Mood</label>
                <div className="emotion-picker">
                  {EMOTIONS.map(emotion => (
                    <div 
                      key={emotion.emoji}
                      className={`emotion-option ${reminderEmotion === emotion.emoji ? 'selected' : ''}`}
                      onClick={() => { playTapSound(); setReminderEmotion(emotion.emoji); }}
                    >
                      <span className="emotion-emoji">{emotion.emoji}</span>
                      <span className="emotion-label">{emotion.label.split('/')[0]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Current Situation/Reason Notes</label>
                <textarea 
                  value={reminderNote}
                  onChange={(e) => setReminderNote(e.target.value)}
                  className="form-input"
                  placeholder="Why did you remember it again? How strong is the urge?"
                  rows="3"
                  style={{ resize: 'none', fontFamily: 'inherit' }}
                  required
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => { playTapSound(); setShowReminderModal(false); }}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Add Reminder Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: GOOGLE SHEETS SETTINGS */}
      {showSettingsModal && (
        <div className="modal-overlay">
          <div className="modal-content" style={{ maxWidth: '480px' }}>
            <div className="modal-header">
              <h3 className="modal-title">⚙️ Google Sheets Sync Settings</h3>
              <button className="btn-close-modal" onClick={() => { playTapSound(); setShowSettingsModal(false); }}>
                &times;
              </button>
            </div>
            
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
              Link your QuickSnap wishlist to Google Sheets. Wishes are automatically synchronized.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginTop: '8px' }}>
              <div className="form-group">
                <label className="form-label">Apps Script Web App URL</label>
                <input 
                  type="text" 
                  value={tempSheetUrl}
                  onChange={(e) => setTempSheetUrl(e.target.value)}
                  className="form-input"
                  placeholder="https://script.google.com/macros/s/.../exec"
                />
              </div>

              {syncStatus !== 'idle' && (
                <div className={`sync-status-banner ${syncStatus}`} style={{
                  padding: '10px',
                  borderRadius: '8px',
                  fontSize: '12px',
                  fontWeight: '600',
                  background: syncStatus === 'syncing' ? '#fef3c7' : syncStatus === 'success' ? '#d1fae5' : '#fee2e2',
                  color: syncStatus === 'syncing' ? '#b45309' : syncStatus === 'success' ? '#065f46' : '#991b1b',
                  border: `1px solid ${syncStatus === 'syncing' ? '#f59e0b' : syncStatus === 'success' ? '#10b981' : '#ef4444'}`,
                }}>
                  {syncStatus === 'syncing' && '⏳ '}
                  {syncStatus === 'success' && '🟢 '}
                  {syncStatus === 'error' && '🔴 '}
                  {syncMessage}
                </div>
              )}

              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button 
                  type="button"
                  className="btn-secondary" 
                  style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                  onClick={() => pushToGoogleSheets(wishes, activities, tempSheetUrl)}
                  disabled={!tempSheetUrl || syncStatus === 'syncing'}
                >
                  📤 Push Local Data
                </button>
                <button 
                  type="button"
                  className="btn-secondary" 
                  style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                  onClick={() => pullFromGoogleSheets(tempSheetUrl)}
                  disabled={!tempSheetUrl || syncStatus === 'syncing'}
                >
                  📥 Pull Cloud Data
                </button>
              </div>
            </div>

            <div className="modal-actions" style={{ marginTop: '16px', borderTop: '1px solid #f1f5f9', paddingTop: '12px' }}>
              <button 
                type="button" 
                className="btn-secondary" 
                onClick={() => {
                  playTapSound();
                  setTempSheetUrl(sheetUrl);
                  setShowSettingsModal(false);
                }}
              >
                Cancel
              </button>
              <button 
                type="button" 
                className="btn-primary" 
                onClick={() => {
                  playSuccessChime();
                  initialPullDone.current = false;
                  setSheetUrl(tempSheetUrl);
                  setShowSettingsModal(false);
                }}
              >
                Save URL
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: LOG RECOVERY ACTIVITY */}
      {showAddActivityModal && (
        <div className="modal-overlay">
          <div className="modal-content">
            <div className="modal-header">
              <h3 className="modal-title">🧘 Log Recovery Activity</h3>
              <button className="btn-close-modal" onClick={() => { playTapSound(); setShowAddActivityModal(false); }}>
                &times;
              </button>
            </div>
            
            <form onSubmit={handleCreateActivity} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Activity Name</label>
                <input 
                  type="text" 
                  value={newActivityName}
                  onChange={(e) => setNewActivityName(e.target.value)}
                  className="form-input"
                  placeholder="e.g. Meditation, Walk, Gym, Family Dinner"
                  required
                />
              </div>

              {/* Multi-select categories using checklist grid */}
              <div className="form-group">
                <label className="form-label">Impacted Life Categories (Select All That Apply)</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', maxHeight: '150px', overflowY: 'auto', border: '1px solid #cbd5e1', padding: '10px', borderRadius: '10px' }}>
                  {Object.keys(CATEGORIES).map(key => {
                    const isSelected = newActivityCategories.includes(key);
                    return (
                      <div 
                        key={key} 
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: 'pointer',
                          padding: '4px',
                          borderRadius: '6px',
                          backgroundColor: isSelected ? 'rgba(37, 99, 235, 0.08)' : 'transparent',
                          transition: 'all 0.15s'
                        }}
                        onClick={() => {
                          playTapSound();
                          if (isSelected) {
                            setNewActivityCategories(prev => prev.filter(k => k !== key));
                          } else {
                            setNewActivityCategories(prev => [...prev, key]);
                          }
                        }}
                      >
                        <span style={{ fontSize: '16px' }}>{isSelected ? '☑️' : '⏹️'}</span>
                        <span style={{ fontSize: '13px' }}>{CATEGORIES[key].emoji} {CATEGORIES[key].label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Duration (Minutes)</label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <input 
                    type="range" 
                    min="5" 
                    max="180" 
                    step="5" 
                    value={newActivityDuration}
                    onChange={(e) => setNewActivityDuration(Number(e.target.value))}
                    style={{ flexGrow: 1, accentColor: 'var(--primary)' }}
                  />
                  <span style={{ fontSize: '14px', fontWeight: 'bold', width: '55px', textAlign: 'right' }}>
                    {newActivityDuration} min
                  </span>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Mood Emoji</label>
                <div style={{ display: 'flex', gap: '10px', fontSize: '24px', cursor: 'pointer' }}>
                  {['😊', '🧘', '💪', '😴', '❤️', '🎉'].map(emoji => (
                    <span 
                      key={emoji}
                      onClick={() => { playTapSound(); setNewActivityMood(emoji); }}
                      style={{
                        padding: '4px 8px',
                        borderRadius: '8px',
                        backgroundColor: newActivityMood === emoji ? 'rgba(37, 99, 235, 0.12)' : 'transparent',
                        border: newActivityMood === emoji ? '2px solid var(--primary)' : '2px solid transparent',
                        transition: 'all 0.15s'
                      }}
                    >
                      {emoji}
                    </span>
                  ))}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">Recovery Energy Level (+{newActivityEnergy})</label>
                <input 
                  type="range" 
                  min="1" 
                  max="10" 
                  value={newActivityEnergy}
                  onChange={(e) => setNewActivityEnergy(Number(e.target.value))}
                  style={{ accentColor: 'var(--accent)' }}
                />
              </div>

              <div className="form-group">
                <label className="form-label">Short Notes</label>
                <input 
                  type="text"
                  value={newActivityNote}
                  onChange={(e) => setNewActivityNote(e.target.value)}
                  className="form-input"
                  placeholder="How do you feel? Any notable detail?"
                />
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-secondary" onClick={() => { playTapSound(); setShowAddActivityModal(false); }}>
                  Cancel
                </button>
                <button type="submit" className="btn-primary">
                  Log Activity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  )
}

export default App
