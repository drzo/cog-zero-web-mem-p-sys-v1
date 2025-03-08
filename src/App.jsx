import React, { useState, useEffect } from 'react';
import { MembraneSystem, Agent, Arena, Relation, DeepTreeEchoRelation, BSeriesTree } from './membranes/index.js';
import { TreeVisualizer } from './components/TreeVisualizer';
import { MembraneVisualizer } from './components/MembraneVisualizer';

function App() {
  const [system, setSystem] = useState(null);
  const [output, setOutput] = useState('');
  const [tree, setTree] = useState(null);
  const [membrane, setMembrane] = useState(null);

  useEffect(() => {
    initializeSystem();
  }, []);

  const initializeSystem = async () => {
    try {
      // Initialize membrane system
      const membraneSystem = new MembraneSystem();

      // Create test agent membrane
      const agentMembrane = await membraneSystem.createMembrane('agent1', {
        parent: 'root',
        objects: [
          { label: 'compute', type: 'capability' },
          { label: 'communicate', type: 'capability' }
        ]
      });

      // Create test arena membrane 
      const arenaMembrane = await membraneSystem.createMembrane('arena1', {
        parent: 'root',
        objects: [
          { label: 'energy', type: 'resource' },
          { label: 'rules', type: 'constraint' }
        ]
      });

      // Initialize Echo State Network
      const echo = new DeepTreeEchoRelation({
        reservoirSize: 50,
        spectralRadius: 0.9,
        inputScaling: 1.0
      });

      // Create test agent
      const agent = new Agent('test-agent', {
        capabilities: ['compute', 'communicate'],
        goals: ['process-data']
      });

      // Create test arena
      const arena = new Arena('test-arena', {
        rules: ['energy_consumption'],
        constraints: ['min_energy: 50']
      });

      // Create relation
      const relation = new Relation(agent.id, arena.id, 'inhabits');

      // Create initial B-Series tree
      const bTree = new BSeriesTree();
      bTree.addNode(bTree.root.id, 'compute', { type: 'capability' });
      bTree.addNode(bTree.root.id, 'communicate', { type: 'capability' });
      setTree(bTree);

      // Set membrane for visualization
      setMembrane({
        id: 'root',
        label: 'System',
        children: [
          {
            id: 'agent1',
            label: 'Agent Membrane',
            objects: agentMembrane.getState('objects')
          },
          {
            id: 'arena1', 
            label: 'Arena Membrane',
            objects: arenaMembrane.getState('objects')
          }
        ]
      });

      setSystem(membraneSystem);
      setOutput('System initialized successfully');

    } catch (error) {
      setOutput(`Error initializing system: ${error.message}`);
    }
  };

  const createTestAgent = async () => {
    try {
      if (!system) {
        throw new Error('System not initialized');
      }

      const agentMembrane = await system.createMembrane('agent2', {
        parent: 'root',
        objects: [
          { label: 'compute', type: 'capability' },
          { label: 'communicate', type: 'capability' }
        ]
      });

      const agent = new Agent('test-agent-2', {
        capabilities: ['compute', 'communicate'],
        goals: ['process-data'],
        state: { energy: 100 }
      });

      await agentMembrane.setState('agent', agent);
      setOutput(`Created agent: ${JSON.stringify(agent, null, 2)}`);

      // Update visualizations
      const newNode = tree.addNode(tree.root.id, 'agent2', { 
        type: 'agent',
        energy: 100 
      });
      tree.addNode(newNode.id, 'compute', { type: 'capability' });
      tree.addNode(newNode.id, 'communicate', { type: 'capability' });
      setTree(new BSeriesTree(tree.root));

      // Update membrane visualization
      setMembrane(prev => ({
        ...prev,
        children: [
          ...prev.children,
          {
            id: 'agent2',
            label: 'Agent 2 Membrane',
            objects: agentMembrane.getState('objects')
          }
        ]
      }));

    } catch (error) {
      setOutput(`Error creating agent: ${error.message}`);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Cognitive Membrane Computing System</h1>
        
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">System Controls</h2>
            <button 
              onClick={createTestAgent}
              disabled={!system}
              className="bg-blue-500 text-white px-4 py-2 rounded hover:bg-blue-600 disabled:opacity-50"
            >
              Create Test Agent
            </button>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6">
            <h2 className="text-xl font-semibold mb-4">System Output</h2>
            <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-48">
              {output}
            </pre>
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 lg:col-span-2">
            <h2 className="text-xl font-semibold mb-4">B-Series Tree Visualization</h2>
            {tree && <TreeVisualizer tree={tree} />}
          </div>

          <div className="bg-white rounded-lg shadow-md p-6 lg:col-span-2">
            <h2 className="text-xl font-semibold mb-4">Membrane System Visualization</h2>
            {membrane && <MembraneVisualizer membrane={membrane} />}
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;