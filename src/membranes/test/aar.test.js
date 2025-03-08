import { AARSystem, AARMembrane } from '../aar.js';

async function testAARSystem() {
  try {
    console.log('Testing AAR System...');
    
    // Create AAR system
    const aarSystem = new AARSystem();

    // Test agent creation
    console.log('\nTesting agent creation...');
    const agent = aarSystem.createAgent('agent1', {
      capabilities: ['move', 'communicate'],
      state: { energy: 100 }
    });
    console.log('Created agent:', agent.toString());

    // Test arena creation
    console.log('\nTesting arena creation...');
    const arena = aarSystem.createArena('arena1', [
      '(when (agent-enters ?agent) (check-capabilities ?agent))',
      '(when (agent-acts ?agent) (consume-energy ?agent 1))'
    ]);
    console.log('Created arena:', arena.toString());

    // Test relation creation
    console.log('\nTesting relation creation...');
    const relation = aarSystem.addRelation('agent1', 'arena1', 'inhabits');
    console.log('Created relation:', relation);

    // Test EMACSLisp evaluation
    console.log('\nTesting Lisp evaluation...');
    const result = await aarSystem.evalLisp(`
      (get-agent 'agent1)
    `);
    console.log('Eval result:', result.toString());

    // Test membrane integration
    console.log('\nTesting AAR Membrane...');
    const membrane = new AARMembrane('test-membrane');

    // Register message handler
    membrane.registerHandler('query-agent', async (data) => {
      const { agentId } = data;
      return await membrane.evalInContext(`
        (get-agent '${agentId})
      `);
    });

    // Test message handling
    console.log('\nTesting message handling...');
    const agentQuery = await membrane.handleMessage({
      type: 'query-agent',
      data: { agentId: 'agent1' }
    });
    console.log('Agent query result:', agentQuery.toString());

    // Test serialization
    console.log('\nTesting serialization...');
    const serialized = await membrane.serialize();
    console.log('Serialized state:', serialized);

    console.log('\nAAR System test completed successfully');

  } catch (error) {
    console.error('AAR System test failed:', error);
  }
}

// Run the test
testAARSystem();