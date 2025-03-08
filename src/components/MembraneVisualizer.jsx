import React, { useEffect, useRef } from 'react';
import * as d3 from 'd3';

export function MembraneVisualizer({ membrane }) {
  const svgRef = useRef();

  useEffect(() => {
    if (!membrane || !svgRef.current) return;

    // Clear previous visualization
    d3.select(svgRef.current).selectAll("*").remove();

    // Setup SVG
    const width = 800;
    const height = 600;
    const svg = d3.select(svgRef.current)
      .attr("width", width)
      .attr("height", height);

    // Create membrane hierarchy
    const root = d3.hierarchy(membrane);
    
    // Create pack layout
    const pack = d3.pack()
      .size([width - 40, height - 40])
      .padding(20);

    // Generate pack data
    const packedData = pack(root);

    // Draw membranes
    const membranes = svg.selectAll("circle")
      .data(packedData.descendants())
      .enter()
      .append("g")
      .attr("transform", d => `translate(${d.x + 20},${d.y + 20})`);

    // Add membrane circles
    membranes.append("circle")
      .attr("r", d => d.r)
      .attr("fill", "none")
      .attr("stroke", "#4a5568")
      .attr("stroke-width", 2)
      .attr("opacity", 0.6);

    // Add membrane labels
    membranes.append("text")
      .attr("text-anchor", "middle")
      .attr("dy", ".3em")
      .style("font-size", "12px")
      .text(d => d.data.label || d.data.id);

    // Add objects within membranes
    if (membrane.objects) {
      const objects = membranes.selectAll(".object")
        .data(d => d.data.objects || [])
        .enter()
        .append("g")
        .attr("class", "object")
        .attr("transform", (d, i, nodes) => {
          const parent = d3.select(nodes[i].parentNode).datum();
          const angle = (i / (parent.data.objects?.length || 1)) * 2 * Math.PI;
          const radius = parent.r * 0.5;
          return `translate(${Math.cos(angle) * radius},${Math.sin(angle) * radius})`;
        });

      objects.append("circle")
        .attr("r", 5)
        .attr("fill", "#4299e1");

      objects.append("text")
        .attr("text-anchor", "middle")
        .attr("dy", -8)
        .style("font-size", "10px")
        .text(d => d.label);
    }

    // Add zoom behavior
    const zoom = d3.zoom()
      .scaleExtent([0.5, 5])
      .on("zoom", (event) => {
        svg.selectAll("g").attr("transform", event.transform);
      });

    svg.call(zoom);

  }, [membrane]);

  return (
    <div className="bg-white p-4 rounded-lg shadow">
      <h3 className="text-lg font-semibold mb-4">Membrane Visualization</h3>
      <svg ref={svgRef} className="w-full" style={{ minHeight: "500px" }}></svg>
    </div>
  );
}