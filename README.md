# NUTECH Smart Campus Route Finder

A responsive, offline-friendly teaching application for finding a shortest route through an illustrative NUTECH campus graph with Breadth-First Search (BFS). It uses HTML, CSS, and vanilla JavaScript; no build step or runtime dependency is needed.

## Run the application

1. Open `index.html` directly in a modern browser, or serve this folder with any static web server.
2. Choose a starting location and destination, then select **Find shortest route**.
3. Use **Next step** to advance manually, or let the animated traversal continue. Choose an animation speed as needed.
4. Click **Reset** to clear the search. Campus map nodes can also be clicked or keyboard-activated to select a location.

## Run the automated tests

Install Node.js (v18 or later), then run from the project directory:

```sh
node --test
```

The test suite checks shortest paths, a source equal to its destination, disconnected vertices, stepwise FIFO order and parent-based reconstruction, and invalid location handling.

## Algorithm

The campus is an **adjacency list**: each location maps to an array of neighboring locations. The graph in `src/app.js` is illustrative; every walkway is treated as one undirected, equal-cost edge.

### Pseudocode

```text
BFS(graph, start, goal):
  queue ← [start]
  head ← 0
  visited ← {start}
  parent[start] ← null

  while head < queue.length:
    current ← queue[head]
    head ← head + 1
    if current = goal: return reconstruct(parent, goal)
    for each neighbor of graph[current]:
      if neighbor not in visited:
        visited.add(neighbor)
        parent[neighbor] ← current
        queue.push(neighbor)

  return no path
```

The implementation uses a queue array with a monotonically increasing head index, avoiding repeated front-removal shifts. The visited set prevents cycles and duplicate enqueues; the parent map stores just enough information to reconstruct the route. The interactive implementation processes one queue item per animation step.

### Sample dry run: North Gate to Central Library

| Action | Queue (front first) | Visited |
| --- | --- | --- |
| Initialize | North Gate | North Gate |
| Explore North Gate | Admin Block, Cafeteria | North Gate, Admin Block, Cafeteria |
| Explore Admin Block | Cafeteria, Central Library, Computing Lab | North Gate, Admin Block, Cafeteria, Central Library, Computing Lab |
| Discover destination | Stop; reconstruct parents | Route: North Gate → Admin Block → Central Library |

This route contains 2 edges. The visual sample panel shows the direct-neighbor case; both demonstrate that BFS discovers destinations in increasing edge distance.

### Why BFS and complexity

BFS is appropriate because the graph is unweighted: all walkways have equal cost, and its FIFO order explores each distance layer before the next. Therefore, the first discovered route is a shortest route by number of edges. For a graph with `V` vertices and `E` edges, traversal takes **O(V + E)** time. The queue, visited set, parent mapping, and reconstructed path use **O(V)** auxiliary space.

## Validation and test results

Executed locally with `node --test`: **5 tests passed, 0 failed**. The suite validates ordinary shortest routes, identical endpoints, disconnected locations, interactive queue progression and parent reconstruction, and unknown endpoints.

## Assumptions and limitations

- The campus map and connections are an illustrative teaching model, not an official NUTECH map.
- The graph is static and undirected. A connection is represented in both vertices' neighbor arrays.
- All edges have equal cost; BFS does not optimize real walking distance, travel time, accessibility, closures, or weighted routes. A weighted model would need a weighted shortest-path algorithm such as Dijkstra's.
- Execution time reports the browser's measured BFS computation in milliseconds and can be near zero for this small graph; it excludes animation delay and rendering.
- The UI is client-side only. It requires a modern browser with SVG, ES6, and the Performance API. Google Fonts are optional; system fallbacks are provided.

## Viva quick notes

- **Why adjacency lists?** They store only existing walkways and allow a traversal to inspect each vertex and edge in O(V + E).
- **Why a visited set?** It prevents repeated processing and cycles, and ensures every vertex is enqueued at most once.
- **Why a parent map?** BFS can find the destination without storing a complete route at each queue entry; the path is reconstructed backwards once the goal is discovered.
- **Why does the first route have minimum edges?** FIFO ordering completes all vertices at distance `d` before processing vertices at distance `d + 1`.
- **What is the complexity?** O(V + E) time and O(V) auxiliary space.
