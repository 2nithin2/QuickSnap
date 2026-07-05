import { useState, useEffect, useRef } from 'react'
import './App.css'
import { calculatePriorityScore, knapsack01 } from './utils/optimizer'
import { playTapSound, playSuccessChime, playAlertSound } from './utils/sounds'
import quickSnapLogo from './assets/QuickSnap.png'

// Predefined emotions for Quick Snap
const EMOTIONS = [
  { emoji: '🤩', label: 'Impulsive/Excited' },
  { emoji: '🤔', label: 'Rational/Reflecting' },
  { emoji: '😩', label: 'Urgent/Desperate' },
  { emoji: '🧘', label: 'Calm/Mindful' }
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

// Initial walkthrough dataset matching the user's specification
const initialWalkthroughWishes = [
  {
    id: 'wish-car',
    name: 'Car',
    cost: 450000,
    logs: [
      { day: 1, emotion: '🤩', note: 'Saw a nice one on the road today' },
      { day: 22, emotion: '🤩', note: 'Car thought crosses your mind again while scrolling online' }
    ]
  },
  {
    id: 'wish-bike',
    name: 'Bike',
    cost: 150000,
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
    logs: [
      { day: 3, emotion: '🤔', note: 'Would be useful for home' }
    ]
  },
  {
    id: 'wish-books',
    name: 'Set of design books',
    cost: 3000,
    logs: [
      { day: 17, emotion: '🧘', note: 'Pass by bookstore, spontaneous thought' }
    ]
  }
];

function App() {
  // --- Persistent State ---
  const [wishes, setWishes] = useState(() => {
    const saved = localStorage.getItem('quicksnap_wishes');
    return saved ? JSON.parse(saved) : [];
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
  const [activeTab, setActiveTab] = useState('wishlist'); // wishlist, optimize, analytics
  const [showAddModal, setShowAddModal] = useState(false);
  const [showReminderModal, setShowReminderModal] = useState(false);
  const [reminderTargetWish, setReminderTargetWish] = useState(null);
  const [expandedTimelines, setExpandedTimelines] = useState({});

  // --- Form States ---
  const [newWishName, setNewWishName] = useState('');
  const [newWishCost, setNewWishCost] = useState('');
  const [newWishNote, setNewWishNote] = useState('');
  const [newWishEmotion, setNewWishEmotion] = useState('🤩');

  const [reminderNote, setReminderNote] = useState('');
  const [reminderEmotion, setReminderEmotion] = useState('🤩');

  // --- Optimization Result ---
  const [optimizeTriggered, setOptimizeTriggered] = useState(false);

  // --- LocalStorage Sync ---
  useEffect(() => {
    localStorage.setItem('quicksnap_wishes', JSON.stringify(wishes));
  }, [wishes]);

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
  const pushToGoogleSheets = async (wishesToSync, url) => {
    if (!url) return;
    setSyncStatus('syncing');
    setSyncMessage('Uploading data to Google Sheets...');
    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(wishesToSync)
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
        setWishes(data);
        setSyncStatus('success');
        setSyncMessage('Loaded wishes successfully!');
        setTimeout(() => setSyncStatus('idle'), 3000);
        playSuccessChime();
      } else {
        throw new Error('Returned data is not a valid wishlist array.');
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
        pushToGoogleSheets(wishes, sheetUrl);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [wishes, sheetUrl]);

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
    setCurrentDay(28);
    setBudget(200000);
    setWeightA(10);
    setWeightB(1);
    setOptimizeTriggered(false);
    setSyncStatus('idle');
    setSyncMessage('');
  };

  // --- Process wishes for current active day ---
  const processedWishes = wishes
    .map(wish => {
      // Filter logs that occurred on or before currentDay
      const activeLogs = wish.logs.filter(log => {
        if (currentDay <= 10000000) {
          // Simulated mode
          if (log.day !== undefined && typeof log.day === 'number') {
            return log.day <= currentDay;
          }
          return log.timestamp <= Date.now();
        } else {
          // Real-time mode
          if (log.timestamp) {
            return log.timestamp <= Date.now();
          }
          return true; // Show walkthrough logs in real-time mode
        }
      });
      if (activeLogs.length === 0) return null; // wish doesn't exist yet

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
        activeLogs: sortedLogs // logs visible at current time
      };

      const score = calculatePriorityScore(itemWithReps, currentDay, weightA, weightB);

      return {
        ...itemWithReps,
        score
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.score - a.score); // Highest priority first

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
      logs: [
        {
          day: isRealTime ? formatDate(new Date()) : currentDay,
          timestamp: Date.now(),
          dateStr: isRealTime ? formatDate(new Date()) : `Day ${currentDay}`,
          emotion: newWishEmotion,
          note: newWishNote || 'Logged initial need'
        }
      ]
    };

    setWishes(prev => [...prev, newWish]);
    playSuccessChime();
    
    // Clear inputs and close modal
    setNewWishName('');
    setNewWishCost('');
    setNewWishNote('');
    setNewWishEmotion('🤩');
    setShowAddModal(false);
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

  // --- Delete wish ---
  const handleDeleteWish = (id) => {
    playAlertSound();
    setWishes(prev => prev.filter(w => w.id !== id));
  };

  // --- Optimization results ---
  const recommendations = knapsack01(processedWishes, currentDay, budget, weightA, weightB);
  const recommendedIds = new Set(recommendations.map(w => w.id));

  const totalCost = recommendations.reduce((sum, w) => sum + w.cost, 0);
  const totalScore = recommendations.reduce((sum, w) => sum + w.score, 0);
  const remainingBudget = budget - totalCost;

  // --- Timeline expanded state toggle ---
  const toggleTimeline = (id) => {
    playTapSound();
    setExpandedTimelines(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  // --- Calculate Emotion Stats for charts ---
  const emotionCounts = {};
  processedWishes.forEach(wish => {
    wish.activeLogs.forEach(log => {
      emotionCounts[log.emotion] = (emotionCounts[log.emotion] || 0) + 1;
    });
  });

  return (
    <div className="quicksnap-root">
      
      {/* HEADER */}
      <header className="app-header">
        <div className="brand">
          <img src={quickSnapLogo} className="brand-logo" alt="Quick Snap Logo" />
          <h1>Quick Snap</h1>
        </div>
        
        <div className="header-actions">
          {/* Tab Selection */}
          <nav className="tab-navigation">
            <button 
              className={`nav-tab ${activeTab === 'wishlist' ? 'active' : ''}`}
              onClick={() => { playTapSound(); setActiveTab('wishlist'); }}
            >
              📋 Wishlist
            </button>
            <button 
              className={`nav-tab ${activeTab === 'optimize' ? 'active' : ''}`}
              onClick={() => { playTapSound(); setActiveTab('optimize'); }}
            >
              🔮 Generate Decisions
            </button>
            <button 
              className={`nav-tab ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => { playTapSound(); setActiveTab('analytics'); }}
            >
              📊 Emotion Analytics
            </button>
          </nav>

          {/* Sync & Settings */}
          <div className="sync-settings-actions">
            {sheetUrl && (
              <span 
                className={`sync-cloud-badge ${syncStatus}`} 
                title={syncMessage || 'Google Sheets Sync Connected - Click to Pull latest data'}
                onClick={() => { playTapSound(); pullFromGoogleSheets(sheetUrl); }}
              >
                {syncStatus === 'syncing' ? '⏳' : syncStatus === 'success' ? '🟢' : syncStatus === 'error' ? '🔴' : '☁️'}
              </span>
            )}
            <button 
              className="btn-settings"
              onClick={() => { playTapSound(); setShowSettingsModal(true); }}
              title="Google Sheets Settings"
            >
              ⚙️ Settings
            </button>
          </div>
        </div>
      </header>

      {/* SIMULATION SANDBOX CONTROLLER */}
      <section className="sim-sandbox">
        <div className="sim-header">
          <div className="sim-title">
            <span>📅</span>
            <span>{currentDay > 10000000 ? 'Real Time Mode (Active)' : 'Simulated Time Sandbox'}</span>
          </div>
          <div className="sim-actions">
            {currentDay <= 10000000 && (
              <button 
                className="btn-sim-reset" 
                style={{ background: 'var(--primary)', color: 'white', borderColor: 'var(--primary)' }}
                onClick={() => { playTapSound(); setCurrentDay(Date.now()); }}
              >
                🕒 Switch to Real Time
              </button>
            )}
            <button className="btn-sim-reset" onClick={handleResetWalkthrough}>
              🔄 Reset to Demo
            </button>
          </div>
        </div>
        
        <div className="sim-slider-container">
          <input 
            type="range" 
            min="1" 
            max="30" 
            value={currentDay > 10000000 ? 30 : currentDay} 
            onChange={(e) => {
              setCurrentDay(Number(e.target.value));
            }}
            className="sim-slider"
          />
          <div className="sim-day-badge">
            {currentDay > 10000000 ? 'Real Time' : `Day ${currentDay}`}
          </div>
        </div>

        {/* Walkthrough Hotspots */}
        <div className="walkthrough-hotspots">
          <span style={{ fontSize: '11px', color: 'var(--text-muted)', alignSelf: 'center', marginRight: '4px' }}>
            Walkthrough Hotspots:
          </span>
          <button 
            className={`hotspot-btn ${currentDay === 1 ? 'active' : ''}`}
            onClick={() => { playTapSound(); setCurrentDay(1); }}
          >
            Day 1 (Add Car, Bike)
          </button>
          <button 
            className={`hotspot-btn ${currentDay === 3 ? 'active' : ''}`}
            onClick={() => { playTapSound(); setCurrentDay(3); }}
          >
            Day 3 (Add Printer)
          </button>
          <button 
            className={`hotspot-btn ${currentDay === 8 ? 'active' : ''}`}
            onClick={() => { playTapSound(); setCurrentDay(8); }}
          >
            Day 8 (Bike Rep 2)
          </button>
          <button 
            className={`hotspot-btn ${currentDay === 15 ? 'active' : ''}`}
            onClick={() => { playTapSound(); setCurrentDay(15); }}
          >
            Day 15 (Bike Rep 3)
          </button>
          <button 
            className={`hotspot-btn ${currentDay === 17 ? 'active' : ''}`}
            onClick={() => { playTapSound(); setCurrentDay(17); }}
          >
            Day 17 (Add Books)
          </button>
          <button 
            className={`hotspot-btn ${currentDay === 22 ? 'active' : ''}`}
            onClick={() => { playTapSound(); setCurrentDay(22); }}
          >
            Day 22 (Car Rep 2)
          </button>
          <button 
            className={`hotspot-btn ${currentDay === 28 ? 'active' : ''}`}
            onClick={() => { playTapSound(); setCurrentDay(28); }}
          >
            Day 28 (Decision Day)
          </button>
        </div>
      </section>

      {/* DASHBOARD TABS GRID */}
      {activeTab === 'wishlist' && (
        <div className="dashboard-grid">
          
          {/* Wish List Main Panel */}
          <div className="wishlist-section">
            <div className="section-header">
              <h2 className="section-title">Active Wishes ({currentDay > 10000000 ? 'Real Time' : `Day ${currentDay}`})</h2>
              <button className="btn-add-wish" onClick={() => { playTapSound(); setShowAddModal(true); }}>
                <span>+</span> Snap New Wish
              </button>
            </div>

            <div className="wishes-list">
              {processedWishes.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">📭</div>
                  <h3>No wishes logged yet.</h3>
                  <p>Change simulated time or click "Snap New Wish" to log a product or hobby need!</p>
                </div>
              ) : (
                processedWishes.map(wish => {
                  const isExpanded = !!expandedTimelines[wish.id];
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

          {/* Quick Info Sidebar */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div className="optimize-panel" style={{ borderStyle: 'dashed' }}>
              <h3 style={{ fontSize: '18px', color: 'var(--primary-light)' }}>Quick Snap Workflow</h3>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', lineHeight: '1.6' }}>
                Whenever you get the need for a product or hobby:
              </p>
              <ol style={{ fontSize: '13px', color: 'var(--text-muted)', paddingLeft: '16px', lineHeight: '1.6' }}>
                <li>Open app & click <strong>Snap New Wish</strong></li>
                <li>Assign price, emoji, and current situation notes.</li>
                <li>When the same desire hits you again weeks later, find the item and click <strong>Wish Reminder</strong> to document your repeat need.</li>
                <li>Every repetition and day you wait increases the item's priority score.</li>
                <li>Go to the <strong>Generate Decisions</strong> tab when you have cash in hand to run optimal budget allocation!</li>
              </ol>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'optimize' && (
        <div className="dashboard-grid">
          
          {/* Optimization parameters input */}
          <div className="optimize-panel">
            <h2 className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              🔮 Optimize Decisions
            </h2>
            <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
              Maximize priority satisfaction within your current budget constraint.
            </p>

            <form onSubmit={(e) => { e.preventDefault(); playSuccessChime(); setOptimizeTriggered(true); }} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="form-group">
                <label className="form-label">Available Budget Constraint</label>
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

              {/* Advanced Priority Weights sliders */}
              <div className="form-group">
                <div style={{ display: 'flex', justifySelf: 'space-between', width: '100%' }}>
                  <label className="form-label" style={{ flexGrow: 1 }}>Repetition Weight (weight_a)</label>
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
                  <label className="form-label" style={{ flexGrow: 1 }}>Days Held Weight (weight_b)</label>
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
                ⚡ Generate Purchases Decision
              </button>
            </form>
          </div>

          {/* Decision Optimization results */}
          <div className="optimize-panel">
            <h2 className="section-title">Optimal Recommendation</h2>
            
            {!optimizeTriggered ? (
              <div style={{ textAlign: 'center', padding: '40px', color: 'var(--text-muted)' }}>
                <span style={{ fontSize: '40px' }}>🤖</span>
                <p style={{ marginTop: '12px', fontSize: '13px' }}>Click "Generate Purchases Decision" to calculate the optimal items to acquire now.</p>
              </div>
            ) : (
              <div className="results-container">
                <div className="rec-summary-box">
                  <div className="summary-row">
                    <span>Allocated Budget:</span>
                    <span className="summary-val">{formatINR(totalCost)} / {formatINR(budget)}</span>
                  </div>
                  <div className="summary-row">
                    <span>Satisfaction Score:</span>
                    <span className="summary-val" style={{ color: 'var(--accent)' }}>{totalScore} pts</span>
                  </div>
                  <div className="summary-row">
                    <span>Saved/Remaining:</span>
                    <span className="summary-val" style={{ color: 'var(--primary-light)' }}>{formatINR(remainingBudget)}</span>
                  </div>
                </div>

                <div className="results-header">Ranked Purchase Decision</div>

                <div className="recommendations-list">
                  {processedWishes.map(wish => {
                    const isSelected = recommendedIds.has(wish.id);
                    return (
                      <div key={wish.id} className={`rec-item ${isSelected ? 'selected' : 'excluded'}`}>
                        <div className="rec-status">
                          {isSelected ? '🟢' : '🔴'}
                        </div>
                        <div className="rec-details">
                          <div className="rec-name">{wish.name}</div>
                          <div className="rec-price">
                            {formatINR(wish.cost)} | {wish.repetitionCount} reps
                          </div>
                        </div>
                        <div className="rec-score-badge">
                          Score: {wish.score}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {recommendations.length > 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.5' }}>
                    💡 **Recommendation Strategy**: Acquiring the highlighted items maximizes your overall utility. Deferred items are saved for future cycles.
                  </p>
                ) : (
                  <p style={{ fontSize: '12px', color: 'var(--danger)' }}>
                    ❌ None of the active wishes fit within the entered budget. Consider allocating more budget or waiting for priority scores to accumulate.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="analytics-tab">
          <h2 className="section-title">📊 Emotion & Need Analytics</h2>
          <p style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            Insights into the motivations and mental triggers behind your snapped wishes.
          </p>

          <div className="chart-row">
            
            {/* Chart 1: Priority Scores */}
            <div className="chart-card">
              <h3 className="chart-title">Priority score breakdown</h3>
              <div className="bars-list">
                {processedWishes.length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No active wishes to display.</p>
                ) : (
                  processedWishes.map(wish => {
                    const maxScore = Math.max(...processedWishes.map(w => w.score)) || 1;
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

            {/* Chart 2: Emotions frequency */}
            <div className="chart-card">
              <h3 className="chart-title">Emotion triggers frequency</h3>
              <div className="bars-list">
                {Object.keys(emotionCounts).length === 0 ? (
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>No emotional logs recorded.</p>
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

      {/* MODAL 1: ADD NEW WISH */}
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
                  placeholder="e.g. Printer, Laptop, Trip"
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
                  placeholder="e.g. 15000"
                  required
                />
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
              Documenting another occurrence of the need for **{reminderTargetWish.name}** on Simulated Day {currentDay}.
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
              Link your Quick Snap data to Google Sheets. If configured, modifications are automatically synced.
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

              {/* Status indicators */}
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

              {/* Sync Actions row */}
              <div style={{ display: 'flex', gap: '10px', marginTop: '4px' }}>
                <button 
                  type="button"
                  className="btn-secondary" 
                  style={{ flex: 1, padding: '8px 12px', fontSize: '13px' }}
                  onClick={() => pushToGoogleSheets(wishes, tempSheetUrl)}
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

    </div>
  )
}

export default App
