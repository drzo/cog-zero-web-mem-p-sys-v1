import { PrologAARSystem } from '../prolog.js';

async function testPrologAAR() {
  try {
    console.log('Testing Prolog AAR System...');
    
    const system = new PrologAARSystem();
    await system.initialize();

    // Test agent creation
    console.log('\nCreating test agent...');
    const agent = await system.createAgent('agent1', {
      capabilities: ['move', 'sense'],
      state: { energy: 100 }
    });
    console.log('Created agent:', agent);

    // Test arena creation
    console.log('\nCreating test arena...');
    const arena = await system.createArena('arena1', {
      requiredCapabilities: ['move', 'communicate'],
      constraints: [
        'energy_above(Props) :- member(state(State), Props), State.energy > 50'
      ]
    });
    console.log('Created arena:', arena);

    // Test relation creation
    console.log('\nCreating test relation...');
    const relation = await system.createRelation('agent1', 'arena1', 'inhabits');
    console.log('Created relation:', relation);

    // Test alignment check
    console.log('\nChecking alignment...');
    const isAligned = await system.checkAlignment('agent1', 'arena1');
    console.log('Alignment status:', isAligned);

    // Test suggested changes
    console.log('\nGetting suggested changes...');
    const changes = await system.getSuggestedChanges('agent1', 'arena1');
    console.log('Suggested changes:', changes);

    console.log('\nProlog AAR test completed successfully');

  } catch (error) {
    console.error('Prolog AAR test failed:', error);
  }
}

// Run the test
testPrologAAR();