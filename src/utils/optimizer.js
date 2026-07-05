/**
 * Quick Snap Decision OS - Core Prioritization & Optimization Engine
 */

/**
 * Calculates priority score using the formula:
 * Score = (Repetition Count * Weight A) + (Days Held * Weight B)
 * 
 * @param {Object} item - The wish item
 * @param {number} currentDay - The simulated current day
 * @param {number} weight_a - Weight for repetition count (default 10)
 * @param {number} weight_b - Weight for days held (default 1)
 * @returns {number} The calculated priority score
 */
export function calculatePriorityScore(item, currentDay, weight_a = 10, weight_b = 1) {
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
  
  const score = (reps * weight_a) + (daysHeld * weight_b);
  return score;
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
 * @returns {Array} Selected wish items
 */
export function knapsack01(items, currentDay, maxCapacity, weight_a = 10, weight_b = 1) {
  // Only include items whose cost is positive and less than or equal to the budget.
  // The items array is already pre-filtered for the active currentDay view in the component.
  const validItems = items.filter(item => {
    const cost = Number(item.cost) || 0;
    return cost > 0 && cost <= maxCapacity;
  });

  if (validItems.length === 0 || maxCapacity <= 0) return [];

  // Capacity is integers for DP. We use Math.floor(cost) to handle.
  // Note: if costs are very large (like 1,50,000) and budget is large (like 2,00,000), 
  // standard DP table of size [n][200000] is around 200k * items, which is extremely fast in JS (< 5ms).
  // But if capacity gets extremely large or contains decimals, we scale it.
  // Let's implement dynamic scaling to keep memory footprint low.
  let scale = 1;
  let W = Math.floor(maxCapacity);
  
  // If capacity is above 5000, let's scale both budget and costs to avoid creating huge tables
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
    const v = calculatePriorityScore(item, currentDay, weight_a, weight_b);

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
