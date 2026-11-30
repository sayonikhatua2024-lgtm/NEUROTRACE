import type { EvidenceCategory, EvidenceEdge, EvidenceNode } from '../types/neurotrace';

export function getUpstreamNodeIds(
  startNodeId: string,
  edges: EvidenceEdge[]
): Set<string> {
  const visited = new Set<string>();
  const queue = [startNodeId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (edge.to === current && !visited.has(edge.from)) {
        visited.add(edge.from);
        queue.push(edge.from);
      }
    }
  }
  return visited;
}

export function getDownstreamNodeIds(
  startNodeId: string,
  edges: EvidenceEdge[]
): Set<string> {
  const visited = new Set<string>();
  const queue = [startNodeId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (edge.from === current && !visited.has(edge.to)) {
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }
  }
  return visited;
}

export function filterEvidenceNodes(
  nodes: EvidenceNode[],
  options: {
    searchQuery: string;
    hiddenCategories: Set<EvidenceCategory>;
  }
): EvidenceNode[] {
  const q = options.searchQuery.trim().toLowerCase();
  return nodes.filter((node) => {
    if (options.hiddenCategories.has(node.category)) return false;
    if (!q) return true;
    return (
      node.label.toLowerCase().includes(q) ||
      node.identifier.toLowerCase().includes(q) ||
      node.category.toLowerCase().includes(q) ||
      node.summary.toLowerCase().includes(q)
    );
  });
}
