// Pattern matching for membrane message filtering
import { MembraneSystem } from './index.js';

export class PatternMatchingMembrane {
  constructor() {
    this.system = new MembraneSystem();
    this.patterns = new Map();
  }

  async createPattern(patternId, matchers) {
    const matcherRules = matchers.map((matcher, idx) => {
      const { pattern, action } = matcher;
      return `[message(X)]'input [${pattern}(X)]'pattern${idx} --> [${action}(X)]'output;`;
    }).join('\n');

    const rules = `
      @model(transition)
      def pattern_${patternId}() {
        @mu = [ [ ]'input [ ]'output ${matchers.map((_, idx) => `[ ]'pattern${idx}`).join(' ')} ]'matcher;
        
        // Pattern matching rules
        ${matcherRules}
        
        // Default rule for unmatched messages
        [message(X)]'input --> [unmatched(X)]'output;
      }
    `;

    const membrane = await this.system.createMembrane(patternId, rules);
    this.patterns.set(patternId, membrane);
    return membrane;
  }

  async matchMessage(patternId, message) {
    const membrane = this.patterns.get(patternId);
    if (!membrane) {
      throw new Error(`Pattern ${patternId} not found`);
    }

    await this.system.addObjects(patternId, {
      input: [`message(${JSON.stringify(message)})`]
    });

    await this.system.evolve(patternId);
    
    const config = await this.system.getConfiguration(patternId);
    return config.output.map(result => {
      const match = result.match(/(\w+)\((.*)\)/);
      return match ? { action: match[1], data: JSON.parse(match[2]) } : null;
    }).filter(Boolean)[0];
  }

  async cleanup(patternId) {
    if (patternId) {
      await this.system.removeMembrane(patternId);
      this.patterns.delete(patternId);
    } else {
      for (const [id] of this.patterns) {
        await this.cleanup(id);
      }
    }
  }
}