/**
 * Quick Snap Decision OS - Core Prioritization & Optimization Engine
 */

/**
 * Calculates priority score using the formula:
 * Score = (Repetition Count * Weight A) + (Days Held * Weight B)
 * If categoryBatteries is provided, it multiplies the score by a deficit boost:
 * Multiplier = 1 + (100 - Battery Level) / 100
 * 
 * @param {Object} item - The wish item
 * @param {number} currentDay - The simulated current day
 * @param {number} weight_a - Weight for repetition count (default 10)
 * @param {number} weight_b - Weight for days held (default 1)
 * @param {Object} categoryBatteries - Optional mapping of category keys to current battery levels (0-100)
 * @returns {number} The calculated priority score
 */
export function calculatePriorityScore(item, currentDay, weight_a = 10, weight_b = 1, categoryBatteries = {}) {
  const reps = Number(item.repetitionCount) || 1;
  const firstLogged = Number(item.firstLoggedDay) || 1;
  
  let daysHeld = 0;
  const refDay = currentDay > 10000000 ? Date.now() : currentDay;
  if (firstLogged > 10000000) {
    const diffMs = Math.max(0, refDay - firstLogged);
    daysHeld = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  } else {
    if (currentDay > 10000000) {
      daysHeld = 0;
    } else {
      daysHeld = Math.max(0, refDay - firstLogged);
    }
  }
  
  let baseScore = (reps * weight_a) + (daysHeld * weight_b);

  // Apply deficit boost if category and battery levels are available
  if (item.category && categoryBatteries[item.category] !== undefined) {
    const battery = categoryBatteries[item.category];
    const deficit = Math.max(0, 100 - battery);
    const multiplier = 1 + (deficit / 100); // 1.0x to 2.0x boost
    baseScore = baseScore * multiplier;
  }
  
  return Math.round(baseScore);
}

/**
 * 0/1 Knapsack optimization (Dynamic Programming)
 * Finds the combination of wishes that maximizes total priority score within the budget capacity.
 * 
 * @param {Array} items - All wishes in the app
 * @param {number} currentDay - Simulated current day
 * @param {number} maxCapacity - Budget constraint (capacity)
 * @param {number} weight_a - Weight for repetition count
 * @param {number} weight_b - Weight for days held
 * @param {Object} categoryBatteries - Optional mapping of category keys to current battery levels (0-100)
 * @returns {Array} Selected wish items
 */
export function knapsack01(items, currentDay, maxCapacity, weight_a = 10, weight_b = 1, categoryBatteries = {}) {
  // Only include items whose cost is positive and less than or equal to the budget.
  const validItems = items.filter(item => {
    const cost = Number(item.cost) || 0;
    return cost > 0 && cost <= maxCapacity;
  });

  if (validItems.length === 0 || maxCapacity <= 0) return [];

  let scale = 1;
  let W = Math.floor(maxCapacity);
  
  if (W > 5000) {
    scale = W / 5000;
    W = 5000;
  }

  const n = validItems.length;
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(W + 1));

  for (let i = 1; i <= n; i++) {
    const item = validItems[i - 1];
    const rawCost = Number(item.cost) || 0;
    const w = Math.max(1, Math.round(rawCost / scale));
    const v = calculatePriorityScore(item, currentDay, weight_a, weight_b, categoryBatteries);

    for (let j = 0; j <= W; j++) {
      if (w <= j) {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i - 1][j - w] + v);
      } else {
        dp[i][j] = dp[i - 1][j];
      }
    }
  }

  // Backtrack to extract the solution
  const chosen = [];
  let j = W;
  for (let i = n; i > 0; i--) {
    const item = validItems[i - 1];
    const rawCost = Number(item.cost) || 0;
    const w = Math.max(1, Math.round(rawCost / scale));

    if (dp[i][j] !== dp[i - 1][j]) {
      chosen.push(item);
      j -= w;
    }
  }

  return chosen.reverse();
}

/**
 * 0/1 Knapsack optimization for recovery activities (Dynamic Programming)
 * Maximizes energy/deficit recovery within a given time constraint.
 * 
 * @param {Array} activitiesPool - Available activities (preset or historical)
 * @param {Object} categoryBatteries - Current battery levels (0-100)
 * @param {number} maxTime - Maximum available time in minutes
 * @returns {Array} Selected activity items
 */
export function knapsackActivities(activitiesPool, categoryBatteries, maxTime) {
  if (!activitiesPool || activitiesPool.length === 0 || maxTime <= 0) return [];

  // Deduplicate activities by name to recommend unique options
  const uniquePool = [];
  const seenNames = new Set();
  activitiesPool.forEach(act => {
    if (!seenNames.has(act.name.toLowerCase())) {
      seenNames.add(act.name.toLowerCase());
      uniquePool.push(act);
    }
  });

  // Calculate dynamic score for each activity based on current battery deficits
  const activitiesWithScores = uniquePool.map(act => {
    let score = 0;
    const cats = act.categories || [];
    cats.forEach(cat => {
      const battery = categoryBatteries[cat] !== undefined ? categoryBatteries[cat] : 100;
      const deficit = Math.max(0, 100 - battery);
      score += deficit + 5; // Add baseline +5 to give a small score even if battery is full
    });
    return { ...act, score };
  });

  // Filter activities that fit within maxTime
  const validActs = activitiesWithScores.filter(act => {
    const dur = Number(act.duration) || 0;
    return dur > 0 && dur <= maxTime;
  });

  if (validActs.length === 0) return [];

  const n = validActs.length;
  const W = Math.floor(maxTime);
  const dp = Array.from({ length: n + 1 }, () => new Float64Array(W + 1));

  for (let i = 1; i <= n; i++) {
    const act = validActs[i - 1];
    const w = Number(act.duration) || 0;
    const v = act.score;

    for (let j = 0; j <= W; j++) {
      if (w <= j) {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i - 1][j - w] + v);
      } else {
        dp[i][j] = dp[i - 1][j];
      }
    }
  }

  // Backtrack to extract the solution
  const chosen = [];
  let j = W;
  for (let i = n; i > 0; i--) {
    const act = validActs[i - 1];
    const w = Number(act.duration) || 0;

    if (dp[i][j] !== dp[i - 1][j]) {
      chosen.push(act);
      j -= w;
    }
  }

  return chosen.reverse();
}

