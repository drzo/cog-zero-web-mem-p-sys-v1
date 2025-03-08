// Example P-system implementation
import { MembraneSystem } from '../index.js';

// Create a simple membrane system that demonstrates basic P-system operations
export async function createSimpleMembraneSystem() {
  const system = new MembraneSystem();
  
  // Define rules for a basic membrane that processes symbols
  const rules = `
    @model(transition)
    def main() {
      @mu = [ [ ]'2 [ ]'3 ]'1;
      
      // Initial multisets
      @ms(2) = a, b;
      @ms(3) = b, c;
      
      // Evolution rules
      [a]'2 --> [b]'2;
      [b]'2 --> [c]'2;
      [b]'3 --> [a]'3;
      [c]'3 --> [b]'3;
    }
  `;

  // Create the membrane system
  const membraneId = 'simple-system';
  await system.createMembrane(membraneId, rules);

  return {
    system,
    membraneId
  };
}