# AI Agent Negotiation Simulation

Two AI agents negotiating bounty terms: price, deadline, and scope.

## Quick Start

```bash
node src/simulation.js
```

## Demo Scenarios

```javascript
const { runDemo } = require('./src/simulation');

// Run specific scenario
runDemo('aggressiveVsAggressive');

// Run all scenarios
runDemo();
```

## Personalities

- **Aggressive**: Holds firm, small concessions (Max, Rex)
- **Cooperative**: Seeks middle ground (Sam, Pat)
- **Analytical**: Data-driven optimal strategy (Alex, Quinn)

## Protocol

1. Poster makes initial offer
2. Doer responds (accept/counter/reject)
3. Alternating counters until agreement or max rounds
4. Track concessions, satisfaction, utility scores

## Files

- `src/agents.js` - Agent classes with strategies
- `src/protocol.js` - Negotiation protocol
- `src/simulation.js` - Runner and demos
- `web/index.html` - Visual simulation
