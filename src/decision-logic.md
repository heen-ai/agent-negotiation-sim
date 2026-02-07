# Decision Logic Documentation

## Overview

This document explains the decision-making rules and strategies used by different agent personalities in the negotiation simulation.

## Agent Roles

### Poster (Client)
- **Goal**: Get work done at best value (low price, fast deadline, full scope)
- **Utility Function**: 50% price + 30% deadline + 20% scope
- **Constraints**: Budget limit, urgency factor

### Doer (Worker)
- **Goal**: Fair compensation for effort (high price, reasonable deadline, manageable scope)
- **Utility Function**: 50% price + 30% deadline fit + 20% skill match
- **Constraints**: Minimum rate, availability, current workload

## Personality Strategies

### 1. Aggressive Strategy

**Philosophy**: Maximize my position, minimal concessions

**Acceptance Threshold**: Starts at 85, decreases by 1.5 per round (floor: 60)

**Initial Offers**:
- Poster: 80% of target price, 70% of preferred deadline
- Doer: Demands 120% of offered price, 120% of deadline

**Counter Strategy**:
- Very small concessions (5% adjustments)
- Price: -5% for poster counters, +20% for doer counters
- Deadline: -10% for poster, +20% for doer
- Satisfaction penalty: -5 per concession

**When to Accept**:
- Only when utility exceeds high threshold (85+ initially)
- Or when approaching max rounds with acceptable terms

### 2. Cooperative Strategy

**Philosophy**: Find win-win, meet in middle

**Acceptance Threshold**: Starts at 70, decreases by 3 per round (floor: 50)

**Initial Offers**:
- Poster: Target price, preferred deadline (fair opening)
- Doer: Meets halfway between offer and desired rate

**Counter Strategy**:
- Moderate concessions (15% adjustments)
- Price: Average of last offer and target
- Deadline: Average of both preferences
- Satisfaction penalty: -3 per concession

**When to Accept**:
- When utility is reasonable (70+ initially)
- Seeks mutual satisfaction over optimal outcome

### 3. Analytical Strategy

**Philosophy**: Calculate optimal based on expected value and opportunity cost

**Acceptance Threshold**: Starts at 75, decreases by 2 per round (floor: 55)
- Factors in opportunity cost of continued negotiation

**Initial Offers**:
- Poster: 95% of target (slightly below for room to negotiate)
- Doer: Based on estimated hours × market rate calculation

**Counter Strategy**:
- Data-driven concessions
- Early rounds: Minimal movement (2%)
- Later rounds: Increase concession size based on urgency factor
- Calculates reservation price and optimal meet point
- Satisfaction penalty: -2 per concession (least emotional impact)

**When to Accept**:
- When expected value of accepting > expected value of continuing
- Considers: probability of better offer, time cost, alternative opportunities

## Negotiation Flow

```
Round 0: Poster makes initial offer
Round 1: Doer responds (accept/counter/reject)
Round 2: Poster responds to counter
Round 3: Doer responds
...continues until agreement or max rounds
```

## Utility Calculation

### Poster Utility Formula
```
priceScore = max(0, 100 - ((price - targetPrice) / targetPrice) * 100)
deadlineScore = max(0, 100 - ((deadline - preferred) / preferred) * 100 * urgency/5)
scopeScore = (offeredScope / baseScope) * 100

utility = (priceScore * 0.5) + (deadlineScore * 0.3) + (scopeScore * 0.2)
```

### Doer Utility Formula
```
estimatedHours = scope.length * 20
minAcceptable = estimatedHours * minHourlyRate
priceScore = min(100, (price / minAcceptable) * 100)
deadlineFit = deadline <= availability ? 100 : max(0, 100 - (deadline - availability) * 10)
workloadMultiplier = workload / 5
adjustedPriceScore = priceScore / workloadMultiplier
skillMatch = matchingSkills / totalScope
scopeScore = skillMatch * 100

utility = (adjustedPriceScore * 0.5) + (deadlineFit * 0.3) + (scopeScore * 0.2)
```

## Concession Tracking

Each agent tracks:
- **Price concessions**: How many times they've moved on price
- **Deadline concessions**: How many times they've flexed on timeline
- **Scope concessions**: Changes to work scope
- **Satisfaction score**: Starts at 100, decreases with each concession

Satisfaction affects:
- Willingness to continue negotiating
- Final acceptance threshold
- Long-term relationship potential (in extended simulations)

## Decision Points

### When to Accept
1. Utility ≥ personality-specific threshold
2. Max rounds approaching with acceptable terms
3. Satisfaction dropping below critical level (accept to avoid deadlock)

### When to Counter
1. Utility < threshold
2. Room for improvement based on concession history
3. Belief other party will move (based on personality)

### When to Reject
1. Offer far below reservation price
2. Max rounds reached without acceptable terms
3. Satisfaction too low to justify any agreement

## Multi-Round Dynamics

- **Early rounds**: Larger gaps, more aggressive counters
- **Middle rounds**: Convergence as both parties move
- **Late rounds**: Smaller movements, approaching reservation prices

The simulation demonstrates how different personalities lead to:
- Different agreement rates
- Different final prices
- Different numbers of rounds to agreement
- Different satisfaction levels for both parties
