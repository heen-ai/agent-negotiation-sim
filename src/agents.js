/**
 * Agent Classes for AI Negotiation Simulation
 * Defines different agent personalities and their negotiation strategies
 */

class Agent {
  constructor(name, personality, config = {}) {
    this.name = name;
    this.personality = personality;
    this.config = {
      minPrice: config.minPrice || 100,
      maxPrice: config.maxPrice || 1000,
      preferredDeadline: config.preferredDeadline || 7,
      maxDeadline: config.maxDeadline || 30,
      scope: config.scope || ['core'],
      ...config
    };
    this.history = [];
    this.concessions = { price: 0, deadline: 0, scope: 0 };
    this.satisfaction = 100;
  }

  evaluateOffer(offer) {
    throw new Error('Must be implemented by subclass');
  }

  decide(offer, round) {
    throw new Error('Must be implemented by subclass');
  }

  generateCounter(offer) {
    throw new Error('Must be implemented by subclass');
  }

  record(event) {
    this.history.push({ timestamp: Date.now(), ...event });
  }

  getState() {
    return {
      name: this.name,
      personality: this.personality,
      concessions: this.concessions,
      satisfaction: this.satisfaction,
      historyLength: this.history.length
    };
  }
}

class PosterAgent extends Agent {
  constructor(name, personality, config) {
    super(name, personality, {
      role: 'poster',
      targetPrice: config.targetPrice || 500,
      maxBudget: config.maxBudget || 800,
      urgency: config.urgency || 5,
      ...config
    });
  }

  evaluateOffer(offer) {
    const { price, deadline, scope } = offer;
    const { targetPrice, preferredDeadline, urgency } = this.config;

    const priceScore = Math.max(0, 100 - ((price - targetPrice) / targetPrice) * 100);
    const deadlineScore = Math.max(0, 100 - ((deadline - preferredDeadline) / preferredDeadline) * 100 * (urgency / 5));
    const baseScope = this.config.scope.length;
    const offeredScope = scope.length;
    const scopeScore = (offeredScope / baseScope) * 100;

    return (priceScore * 0.5) + (deadlineScore * 0.3) + (scopeScore * 0.2);
  }

  decide(offer, round) {
    const utility = this.evaluateOffer(offer);
    const strategy = STRATEGIES[this.personality];
    const threshold = strategy.acceptThreshold(round);

    if (utility >= threshold) {
      return { action: 'ACCEPT', reason: `Utility ${utility.toFixed(1)} meets threshold ${threshold.toFixed(1)}` };
    } else if (round >= strategy.maxRounds) {
      return { action: 'REJECT', reason: 'Max rounds reached' };
    } else {
      return { action: 'COUNTER', reason: `Utility ${utility.toFixed(1)} below threshold` };
    }
  }

  generateCounter(offer) {
    const strategy = STRATEGIES[this.personality];
    return strategy.counterStrategy(this, offer, 'poster');
  }

  generateInitialOffer() {
    const strategy = STRATEGIES[this.personality];
    return strategy.initialOffer(this);
  }
}

class DoerAgent extends Agent {
  constructor(name, personality, config) {
    super(name, personality, {
      role: 'doer',
      minRate: config.minRate || 50,
      availability: config.availability || 10,
      skills: config.skills || ['core'],
      workload: config.workload || 5,
      ...config
    });
  }

  evaluateOffer(offer) {
    const { price, deadline, scope } = offer;
    const { minRate, availability, workload } = this.config;

    const estimatedEffort = scope.length * 3;
    const minAcceptablePrice = estimatedEffort * minRate;
    const priceScore = Math.min(100, (price / minAcceptablePrice) * 100);
    const deadlineFit = deadline <= availability ? 100 : Math.max(0, 100 - (deadline - availability) * 10);
    const workloadMultiplier = workload / 5;
    const adjustedPriceScore = priceScore / workloadMultiplier;
    const skillMatch = scope.filter(s => this.config.skills.includes(s) || s === 'core').length;
    const scopeScore = (skillMatch / scope.length) * 100;

    return (adjustedPriceScore * 0.5) + (deadlineFit * 0.3) + (scopeScore * 0.2);
  }

  decide(offer, round) {
    const utility = this.evaluateOffer(offer);
    const strategy = STRATEGIES[this.personality];
    const threshold = strategy.acceptThreshold(round);

    if (utility >= threshold) {
      return { action: 'ACCEPT', reason: `Utility ${utility.toFixed(1)} meets threshold ${threshold.toFixed(1)}` };
    } else if (round >= strategy.maxRounds) {
      return { action: 'REJECT', reason: 'Max rounds reached' };
    } else {
      return { action: 'COUNTER', reason: `Utility ${utility.toFixed(1)} below threshold` };
    }
  }

  generateCounter(offer) {
    const strategy = STRATEGIES[this.personality];
    return strategy.counterStrategy(this, offer, 'doer');
  }

  generateInitialResponse(offer) {
    const strategy = STRATEGIES[this.personality];
    return strategy.counterStrategy(this, offer, 'doer');
  }
}

const STRATEGIES = {
  aggressive: {
    maxRounds: 8,
    acceptThreshold: (round) => Math.max(60, 85 - round * 1.5),
    initialOffer: (agent) => ({
      price: Math.round(agent.config.targetPrice * 0.8),
      deadline: Math.max(3, Math.round(agent.config.preferredDeadline * 0.7)),
      scope: agent.config.scope,
      justification: 'Market rate'
    }),
    counterStrategy: (agent, offer, role) => {
      agent.concessions.price = Math.min(agent.concessions.price + 1, 5);
      agent.satisfaction -= 5;
      if (role === 'poster') {
        return {
          price: Math.round(offer.price * 0.95),
          deadline: Math.max(agent.config.preferredDeadline, Math.round(offer.deadline * 0.9)),
          scope: offer.scope,
          justification: `Counter ${agent.concessions.price}: Budget tight`
        };
      } else {
        return {
          price: Math.round(offer.price * 1.2),
          deadline: Math.min(agent.config.availability, Math.round(offer.deadline * 1.2)),
          scope: offer.scope,
          justification: `Counter ${agent.concessions.price}: Expertise required`
        };
      }
    }
  },

  cooperative: {
    maxRounds: 6,
    acceptThreshold: (round) => Math.max(50, 70 - round * 3),
    initialOffer: (agent) => ({
      price: agent.config.targetPrice,
      deadline: agent.config.preferredDeadline,
      scope: agent.config.scope,
      justification: 'Fair rate, open to discussion'
    }),
    counterStrategy: (agent, offer, role) => {
      agent.concessions.price = Math.min(agent.concessions.price + 1, 10);
      agent.satisfaction -= 3;
      if (role === 'poster') {
        return {
          price: Math.round((offer.price + agent.config.targetPrice) / 2),
          deadline: Math.round((offer.deadline + agent.config.preferredDeadline) / 2),
          scope: offer.scope,
          justification: 'Finding middle ground'
        };
      } else {
        return {
          price: Math.round(offer.price * 1.05),
          deadline: offer.deadline,
          scope: offer.scope,
          justification: 'Meet halfway?'
        };
      }
    }
  },

  analytical: {
    maxRounds: 10,
    acceptThreshold: (round) => Math.max(55, 75 - round * 2),
    initialOffer: (agent) => ({
      price: Math.round(agent.config.targetPrice * 0.95),
      deadline: agent.config.preferredDeadline,
      scope: agent.config.scope,
      justification: 'Market analysis'
    }),
    counterStrategy: (agent, offer, role) => {
      const roundsSoFar = agent.history.length;
      const urgencyFactor = Math.min(roundsSoFar / 5, 1);
      agent.concessions.price += 1;
      agent.satisfaction -= 2;
      if (role === 'poster') {
        return {
          price: Math.round(offer.price * (1 + (roundsSoFar < 3 ? 0.02 : 0.05 * urgencyFactor))),
          deadline: Math.round(offer.deadline * (1 + (roundsSoFar < 4 ? 0 : 0.1 * urgencyFactor))),
          scope: offer.scope,
          justification: `Optimal concession round ${roundsSoFar + 1}`
        };
      } else {
        const targetPrice = offer.price * 1.15;
        const meetFactor = 0.7 + (urgencyFactor * 0.2);
        return {
          price: Math.round(offer.price + (targetPrice - offer.price) * meetFactor),
          deadline: Math.min(agent.config.availability, offer.deadline + 2),
          scope: offer.scope,
          justification: `Calculated: ${scope.length * 20}h @ market rate`
        };
      }
    }
  }
};

function createAgent(name, role, personality, config = {}) {
  if (role === 'poster') return new PosterAgent(name, personality, config);
  if (role === 'doer') return new DoerAgent(name, personality, config);
  throw new Error(`Unknown role: ${role}`);
}

const AGENT_TEMPLATES = {
  poster: {
    aggressive: { name: 'Max', personality: 'aggressive', config: { targetPrice: 400, maxBudget: 600, urgency: 8 } },
    cooperative: { name: 'Sam', personality: 'cooperative', config: { targetPrice: 500, maxBudget: 750, urgency: 5 } },
    analytical: { name: 'Alex', personality: 'analytical', config: { targetPrice: 450, maxBudget: 700, urgency: 6 } }
  },
  doer: {
    aggressive: { name: 'Rex', personality: 'aggressive', config: { minRate: 75, availability: 14, workload: 7 } },
    cooperative: { name: 'Pat', personality: 'cooperative', config: { minRate: 60, availability: 10, workload: 5 } },
    analytical: { name: 'Quinn', personality: 'analytical', config: { minRate: 65, availability: 12, workload: 6 } }
  }
};

module.exports = { Agent, PosterAgent, DoerAgent, createAgent, AGENT_TEMPLATES, STRATEGIES };
