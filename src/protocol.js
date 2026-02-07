/**
 * Negotiation Protocol
 * Defines the message types, rounds, and negotiation flow
 */

const MESSAGE_TYPES = {
  OFFER: 'OFFER',
  COUNTER: 'COUNTER',
  ACCEPT: 'ACCEPT',
  REJECT: 'REJECT',
  WITHDRAW: 'WITHDRAW'
};

const NEGOTIATION_STATUS = {
  PENDING: 'PENDING',
  ACTIVE: 'ACTIVE',
  ACCEPTED: 'ACCEPTED',
  REJECTED: 'REJECTED',
  EXPIRED: 'EXPIRED'
};

class NegotiationMessage {
  constructor(type, from, to, offer, justification, metadata = {}) {
    this.id = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.type = type;
    this.from = from;
    this.to = to;
    this.offer = offer;
    this.justification = justification;
    this.timestamp = Date.now();
    this.metadata = metadata;
  }
}

class Offer {
  constructor(price, deadline, scope, constraints = {}) {
    this.price = price;
    this.deadline = deadline;
    this.scope = Array.isArray(scope) ? scope : [scope];
    this.constraints = constraints;
    this.createdAt = Date.now();
  }

  clone() {
    return new Offer(this.price, this.deadline, [...this.scope], { ...this.constraints });
  }

  diff(other) {
    return {
      priceChange: other.price - this.price,
      deadlineChange: other.deadline - this.deadline,
      scopeAdded: other.scope.filter(s => !this.scope.includes(s)),
      scopeRemoved: this.scope.filter(s => !other.scope.includes(s))
    };
  }
}

class NegotiationSession {
  constructor(poster, doer, config = {}) {
    this.id = `neg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    this.poster = poster;
    this.doer = doer;
    this.messages = [];
    this.status = NEGOTIATION_STATUS.PENDING;
    this.currentRound = 0;
    this.maxRounds = config.maxRounds || 10;
    this.currentOffer = null;
    this.agreement = null;
    this.startedAt = null;
    this.endedAt = null;
    this.config = config;
  }

  start() {
    this.status = NEGOTIATION_STATUS.ACTIVE;
    this.startedAt = Date.now();
    
    const initialOffer = this.poster.generateInitialOffer();
    this.currentOffer = new Offer(initialOffer.price, initialOffer.deadline, initialOffer.scope);
    
    const message = new NegotiationMessage(
      MESSAGE_TYPES.OFFER,
      this.poster.name,
      this.doer.name,
      this.currentOffer,
      initialOffer.justification,
      { round: 0 }
    );
    
    this.messages.push(message);
    this.poster.record({ type: 'sent', message });
    this.doer.record({ type: 'received', message });
    
    return message;
  }

  nextRound() {
    if (this.status !== NEGOTIATION_STATUS.ACTIVE) {
      throw new Error('Negotiation not active');
    }
    
    this.currentRound++;
    
    if (this.currentRound > this.maxRounds) {
      this.status = NEGOTIATION_STATUS.EXPIRED;
      this.endedAt = Date.now();
      return { status: 'EXPIRED', reason: 'Max rounds reached' };
    }

    const isPosterTurn = this.currentRound % 2 === 1;
    const currentAgent = isPosterTurn ? this.poster : this.doer;
    const otherAgent = isPosterTurn ? this.doer : this.poster;
    
    const decision = currentAgent.decide(this.currentOffer, this.currentRound);
    
    if (decision.action === 'ACCEPT') {
      return this._handleAccept(currentAgent, otherAgent, decision.reason);
    } else if (decision.action === 'REJECT') {
      return this._handleReject(currentAgent, otherAgent, decision.reason);
    } else {
      return this._handleCounter(currentAgent, otherAgent);
    }
  }

  _handleAccept(accepter, offerer, reason) {
    const message = new NegotiationMessage(
      MESSAGE_TYPES.ACCEPT,
      accepter.name,
      offerer.name,
      this.currentOffer,
      reason,
      { round: this.currentRound, final: true }
    );
    
    this.messages.push(message);
    accepter.record({ type: 'accept', message });
    offerer.record({ type: 'accepted', message });
    
    this.status = NEGOTIATION_STATUS.ACCEPTED;
    this.endedAt = Date.now();
    this.agreement = {
      price: this.currentOffer.price,
      deadline: this.currentOffer.deadline,
      scope: this.currentOffer.scope,
      acceptedBy: accepter.name,
      acceptedAt: this.endedAt,
      rounds: this.currentRound
    };
    
    return { status: 'ACCEPTED', message, agreement: this.agreement };
  }

  _handleReject(rejecter, offerer, reason) {
    const message = new NegotiationMessage(
      MESSAGE_TYPES.REJECT,
      rejecter.name,
      offerer.name,
      this.currentOffer,
      reason,
      { round: this.currentRound, final: true }
    );
    
    this.messages.push(message);
    rejecter.record({ type: 'reject', message });
    offerer.record({ type: 'rejected', message });
    
    this.status = NEGOTIATION_STATUS.REJECTED;
    this.endedAt = Date.now();
    
    return { status: 'REJECTED', message, reason };
  }

  _handleCounter(counterer, offeree) {
    const counter = counterer.generateCounter(this.currentOffer);
    this.currentOffer = new Offer(counter.price, counter.deadline, counter.scope);
    
    const message = new NegotiationMessage(
      MESSAGE_TYPES.COUNTER,
      counterer.name,
      offeree.name,
      this.currentOffer,
      counter.justification,
      { round: this.currentRound }
    );
    
    this.messages.push(message);
    counterer.record({ type: 'counter', message });
    offeree.record({ type: 'countered', message });
    
    return { status: 'CONTINUING', message, round: this.currentRound };
  }

  runToCompletion(maxRounds = null) {
    if (this.status === NEGOTIATION_STATUS.PENDING) {
      this.start();
    }
    
    const limit = maxRounds || this.maxRounds;
    
    while (this.status === NEGOTIATION_STATUS.ACTIVE && this.currentRound < limit) {
      const result = this.nextRound();
      if (result.status === 'ACCEPTED' || result.status === 'REJECTED') {
        break;
      }
    }
    
    return this.getResult();
  }

  getResult() {
    return {
      id: this.id,
      status: this.status,
      poster: this.poster.getState(),
      doer: this.doer.getState(),
      rounds: this.currentRound,
      agreement: this.agreement,
      messages: this.messages.length,
      duration: this.endedAt ? this.endedAt - this.startedAt : null,
      finalOffer: this.currentOffer
    };
  }

  getTranscript() {
    return this.messages.map(m => ({
      round: m.metadata.round || '-',
      from: m.from,
      to: m.to,
      type: m.type,
      price: m.offer.price,
      deadline: m.offer.deadline,
      justification: m.justification
    }));
  }
}

class NegotiationProtocol {
  static createSession(poster, doer, config = {}) {
    return new NegotiationSession(poster, doer, config);
  }

  static runSimulation(scenario, config = {}) {
    const { posterConfig, doerConfig } = scenario;
    const { createAgent } = require('./agents');
    
    const poster = createAgent(posterConfig.name, 'poster', posterConfig.personality, posterConfig.config);
    const doer = createAgent(doerConfig.name, 'doer', doerConfig.personality, doerConfig.config);
    
    const session = new NegotiationSession(poster, doer, config);
    return session.runToCompletion();
  }

  static batchSimulate(scenarios, config = {}) {
    return scenarios.map(scenario => ({
      scenario: `${scenario.posterConfig.name} vs ${scenario.doerConfig.name}`,
      result: this.runSimulation(scenario, config)
    }));
  }
}

module.exports = {
  MESSAGE_TYPES,
  NEGOTIATION_STATUS,
  NegotiationMessage,
  Offer,
  NegotiationSession,
  NegotiationProtocol
};
