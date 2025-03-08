import { Session } from 'tau-prolog';
import { promisify } from 'util';

export class PrologEngine {
  constructor() {
    this.session = new Session();
    this.consult = promisify(this.session.consult);
    this.query = promisify(this.session.query);
    this.answer = promisify(this.session.answer);
  }

  // Initialize Prolog knowledge base with AAR rules
  async initialize() {
    const baseRules = `
      % Agent-Arena-Relation core predicates
      agent(Id, Properties) :- stored_agent(Id, Properties).
      arena(Id, Rules) :- stored_arena(Id, Rules).
      relation(AgentId, ArenaId, Type) :- stored_relation(AgentId, ArenaId, Type).

      % Alignment rules
      aligned(AgentId, ArenaId) :-
        agent(AgentId, AgentProps),
        arena(ArenaId, Rules),
        relation(AgentId, ArenaId, Type),
        check_alignment(AgentProps, Rules).

      % Property checking
      check_alignment(AgentProps, Rules) :-
        check_capabilities(AgentProps, Rules),
        check_constraints(AgentProps, Rules).

      % Capability verification
      check_capabilities(AgentProps, Rules) :-
        member(capabilities(Caps), AgentProps),
        member(required_capabilities(ReqCaps), Rules),
        subset(ReqCaps, Caps).

      % Constraint validation  
      check_constraints(AgentProps, Rules) :-
        member(constraints(Constraints), Rules),
        forall(member(Constraint, Constraints),
          satisfies_constraint(AgentProps, Constraint)).

      % Constraint satisfaction
      satisfies_constraint(Props, Constraint) :-
        call(Constraint, Props).

      % Backpropagation rules
      suggest_changes(AgentId, ArenaId, Changes) :-
        agent(AgentId, CurrentProps),
        arena(ArenaId, Rules),
        \+ aligned(AgentId, ArenaId),
        find_missing_capabilities(CurrentProps, Rules, MissingCaps),
        find_violated_constraints(CurrentProps, Rules, Violations),
        append(MissingCaps, Violations, Changes).

      % Find missing capabilities
      find_missing_capabilities(Props, Rules, Missing) :-
        member(capabilities(Caps), Props),
        member(required_capabilities(ReqCaps), Rules),
        findall(Cap, (member(Cap, ReqCaps), \+ member(Cap, Caps)), Missing).

      % Find constraint violations
      find_violated_constraints(Props, Rules, Violations) :-
        member(constraints(Constraints), Rules),
        findall(Violation,
          (member(Constraint, Constraints),
           \+ satisfies_constraint(Props, Constraint),
           Violation = violated_constraint(Constraint)),
          Violations).
    `;

    await this.consult(baseRules);
  }

  // Add agent to knowledge base
  async addAgent(id, properties) {
    const fact = `stored_agent(${id}, ${this.formatProperties(properties)}).`;
    await this.consult(fact);
  }

  // Add arena to knowledge base
  async addArena(id, rules) {
    const fact = `stored_arena(${id}, ${this.formatRules(rules)}).`;
    await this.consult(fact);
  }

  // Add relation to knowledge base
  async addRelation(agentId, arenaId, type) {
    const fact = `stored_relation(${agentId}, ${arenaId}, ${type}).`;
    await this.consult(fact);
  }

  // Check alignment between agent and arena
  async checkAlignment(agentId, arenaId) {
    await this.query(`aligned(${agentId}, ${arenaId}).`);
    const result = await this.answer();
    return result !== false;
  }

  // Get suggested changes for alignment
  async getSuggestedChanges(agentId, arenaId) {
    await this.query(`suggest_changes(${agentId}, ${arenaId}, Changes).`);
    const result = await this.answer();
    return result ? this.parseChanges(result.Changes) : [];
  }

  // Format properties for Prolog
  formatProperties(properties) {
    const terms = [];
    if (properties.capabilities) {
      terms.push(`capabilities([${properties.capabilities.map(c => `'${c}'`).join(', ')}])`);
    }
    if (properties.state) {
      terms.push(`state(${JSON.stringify(properties.state)})`);
    }
    return `[${terms.join(', ')}]`;
  }

  // Format rules for Prolog
  formatRules(rules) {
    const terms = [];
    if (rules.requiredCapabilities) {
      terms.push(`required_capabilities([${rules.requiredCapabilities.map(c => `'${c}'`).join(', ')}])`);
    }
    if (rules.constraints) {
      terms.push(`constraints([${rules.constraints.join(', ')}])`);
    }
    return `[${terms.join(', ')}]`;
  }

  // Parse changes from Prolog result
  parseChanges(changes) {
    return changes.map(change => {
      if (change.startsWith('missing_capability')) {
        return {
          type: 'missing_capability',
          capability: change.match(/missing_capability\((.*?)\)/)[1]
        };
      }
      if (change.startsWith('violated_constraint')) {
        return {
          type: 'violated_constraint',
          constraint: change.match(/violated_constraint\((.*?)\)/)[1]
        };
      }
      return change;
    });
  }
}

// AAR System with Prolog integration
export class PrologAARSystem {
  constructor() {
    this.prolog = new PrologEngine();
    this.initialized = false;
  }

  async initialize() {
    if (!this.initialized) {
      await this.prolog.initialize();
      this.initialized = true;
    }
  }

  async createAgent(id, properties) {
    await this.initialize();
    await this.prolog.addAgent(id, properties);
    return { id, properties };
  }

  async createArena(id, rules) {
    await this.initialize();
    await this.prolog.addArena(id, rules);
    return { id, rules };
  }

  async createRelation(agentId, arenaId, type) {
    await this.initialize();
    await this.prolog.addRelation(agentId, arenaId, type);
    return { agentId, arenaId, type };
  }

  async checkAlignment(agentId, arenaId) {
    await this.initialize();
    return await this.prolog.checkAlignment(agentId, arenaId);
  }

  async getSuggestedChanges(agentId, arenaId) {
    await this.initialize();
    return await this.prolog.getSuggestedChanges(agentId, arenaId);
  }
}