import React, { useEffect } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Panel
} from 'reactflow';
import 'reactflow/dist/style.css';

const nodeTypes = {
  custom: ({ data }) => (
    <div className="px-4 py-2 shadow-md rounded-md bg-white border-2 border-gray-200">
      <div className="flex items-center">
        <div className="ml-2">
          <div className="text-sm font-bold">{data.label}</div>
          {data.properties && (
            <div className="text-xs text-gray-500">
              {Object.entries(data.properties).map(([key, value]) => (
                <div key={key}>{`${key}: ${value}`}</div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
};

export function TreeVisualizer({ tree }) {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  useEffect(() => {
    if (!tree) return;

    const nodes = [];
    const edges = [];
    let nodeIndex = 0;

    // Recursively process tree nodes
    const processNode = (node, x = 0, y = 0, level = 0) => {
      const currentIndex = nodeIndex++;
      
      // Create node
      nodes.push({
        id: node.id,
        type: 'custom',
        position: { x: x * 250, y: y * 100 },
        data: { 
          label: node.label,
          properties: Object.fromEntries(node.properties)
        }
      });

      // Create edge to parent
      if (node.parent) {
        edges.push({
          id: `e${node.parent.id}-${node.id}`,
          source: node.parent.id,
          target: node.id,
          type: 'smoothstep',
          animated: true
        });
      }

      // Process children
      let childX = x - (node.children.size - 1) / 2;
      for (const child of node.children.values()) {
        processNode(child, childX, y + 1, level + 1);
        childX++;
      }
    };

    // Start processing from root
    processNode(tree.root);

    setNodes(nodes);
    setEdges(edges);
  }, [tree, setNodes, setEdges]);

  return (
    <div style={{ width: '100%', height: '500px' }}>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        nodeTypes={nodeTypes}
        fitView
        attributionPosition="bottom-left"
      >
        <Controls />
        <MiniMap />
        <Background variant="dots" gap={12} size={1} />
        <Panel position="top-right">
          <div className="bg-white p-2 rounded shadow">
            <h3 className="text-sm font-bold">Tree Info</h3>
            <p className="text-xs">Nodes: {nodes.length}</p>
            <p className="text-xs">Edges: {edges.length}</p>
          </div>
        </Panel>
      </ReactFlow>
    </div>
  );
}