/**
 * Simulation Runner
 * Executes negotiation scenarios and provides analysis
 */

const { createAgent, AGENT_TEMPLATES } = require('./agents');
const { NegotiationProtocol, NEGOTIATION_STATUS } = require('./protocol');

class SimulationRunner {
  constructor(config = {}) {
    this.config = {
      maxRounds: config.maxRounds || 10,
      verbose: config.verbose || false,
      ...config
    };
    this.results = [];
  }

  run(posterTemplate, doerTemplate, customConfig = {}) {
    const poster = createAgent(
      posterTemplate.name,
      'poster',
      posterTemplate.personality,
      posterTemplate.config
    );
    
    const doer = createAgent(
      doerTemplate.name,
      'doer',
      doerTemplate.personality,
      doerTemplate.config
    );

    const config = { ...this.config, ...customConfig };
    const session = NegotiationProtocol.createSession(poster, doer, config);
    
    if (this.config.verbose) {
      console.log(`\n=== ${poster.name} (${poster.personality}) vs ${doer.name} (${doer.personality}) ===`);
    }

    session.start();
    
    if (this.config.verbose) {
      const initial = session.messages[0];
      console.log(`\nRound 0 - Initial Offer from ${initial.from}:`);
      console.log(`  Price: $${initial.offer.price}`);
      console.log(`  Deadline: ${initial.offer.deadline} days`);
      console.log(`  Justification: ${initial.justification}`);
    }

    while (session.status === NEGOTIATION_STATUS.ACTIVE) {
      const result = session.nextRound();
      
      if (this.config.verbose) {
        this._logRound(result);
      }
      
      if (result.status === 'ACCEPTED' || result.status === 'REJECTED') {
        break;
      }
    }

    const finalResult = session.getResult();
    this.results.push(finalResult);
    
    return finalResult;
  }

  _logRound(result) {
    if (result.status === 'CONTINUING') {
      const msg = result.message;
      console.log(`\nRound ${result.round} - Counter from ${msg.from}:`);
      console.log(`  Price: $${msg.offer.price}`);
      console.log(`  Deadline: ${msg.offer.deadline} days`);
      console.log(`  Justification: ${msg.justification}`);
    } else if (result.status === 'ACCEPTED') {
      console.log(`\n✅ AGREEMENT REACHED!`);
      console.log(`  Price: $${result.agreement.price}`);
      console.log(`  Deadline: ${result.agreement.deadline} days`);
      console.log(`  Rounds: ${result.agreement.rounds}`);
      console.log(`  Accepted by: ${result.agreement.acceptedBy}`);
    } else if (result.status === 'REJECTED') {
      console.log(`\n❌ NEGOTIATION FAILED`);
      console.log(`  Reason: ${result.reason}`);
    }
  }

  runAllCombinations(templates = null) {
    const t = templates || AGENT_TEMPLATES;
    const personalities = ['aggressive', 'cooperative', 'analytical'];
    
    for (const pPersonality of personalities) {
      for (const dPersonality of personalities) {
        this.run(t.poster[pPersonality], t.doer[dPersonality]);
      }
    }
    
    return this.analyze();
  }

  analyze() {
    const total = this.results.length;
    const accepted = this.results.filter(r => r.status === NEGOTIATION_STATUS.ACCEPTED).length;
    const rejected = this.results.filter(r => r.status === NEGOTIATION_STATUS.REJECTED).length;
    const expired = this.results.filter(r => r.status === NEGOTIATION_STATUS.EXPIRED).length;
    
    const agreements = this.results.filter(r => r.agreement);
    const avgRounds = agreements.length 
      ? agreements.reduce((sum, r) => sum + r.rounds, 0) / agreements.length 
      : 0;
    
    const avgPrice = agreements.length
      ? agreements.reduce((sum, r) => sum + r.agreement.price, 0) / agreements.length
      : 0;

    return {
      total,
      accepted,
      rejected,
      expired,
      successRate: total > 0 ? (accepted / total * 100).toFixed(1) : 0,
      avgRounds: avgRounds.toFixed(1),
      avgPrice: avgPrice.toFixed(0),
      results: this.results
    };
  }

  reset() {
    this.results = [];
  }
}

// Demo scenarios
const DEMO_SCENARIOS = {
  aggressiveVsAggressive: {
    poster: AGENT_TEMPLATES.poster.aggressive,
    doer: AGENT_TEMPLATES.doer.aggressive,
    description: 'Two aggressive negotiators clash'
  },
  
  cooperativeVsCooperative: {
    poster: AGENT_TEMPLATES.poster.cooperative,
    doer: AGENT_TEMPLATES.doer.cooperative,
    description: 'Both parties seek win-win'
  },
  
  analyticalVsAnalytical: {
    poster: AGENT_TEMPLATES.poster.analytical,
    doer: AGENT_TEMPLATES.doer.analytical,
    description: 'Data-driven optimization battle'
  },
  
  aggressivePosterCooperativeDoer: {
    poster: AGENT_TEMPLATES.poster.aggressive,
    doer: AGENT_TEMPLATES.doer.cooperative,
    description: 'Aggressive client vs cooperative worker'
  },
  
  cooperativePosterAggressiveDoer: {
    poster: AGENT_TEMPLATES.poster.cooperative,
    doer: AGENT_TEMPLATES.doer.aggressive,
    description: 'Cooperative client vs aggressive worker'
  }
};

function runDemo(scenarioName = null) {
  const runner = new SimulationRunner({ verbose: true });
  
  if (scenarioName && DEMO_SCENARIOS[scenarioName]) {
    const scenario = DEMO_SCENARIOS[scenarioName];
    console.log(`\n🎭 ${scenario.description}`);
    return runner.run(scenario.poster, scenario.doer);
  }
  
  console.log('\n🎭 Running all demo scenarios...\n');
  
  for (const [name, scenario] of Object.entries(DEMO_SCENARIOS)) {
    console.log(`\n--- ${name} ---`);
    console.log(scenario.description);
    runner.run(scenario.poster, scenario.doer);
  }
  
  return runner.analyze();
}

function runQuickSimulation(posterPersonality, doerPersonality) {
  const runner = new SimulationRunner();
  return runner.run(
    AGENT_TEMPLATES.poster[posterPersonality],
    AGENT_TEMPLATES.doer[doerPersonality]
  );
}

module.exports = {
  SimulationRunner,
  DEMO_SCENARIOS,
  runDemo,
  runQuickSimulation
};

// CLI usage
if (require.main === module) {
  const scenario = process.argv[2];
  runDemo(scenario);
}
