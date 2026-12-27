(function () {
  'use strict';

  const locations = {
    'North Gate': { x: 103, y: 80, kind: 'gate' },
    'Admin Block': { x: 282, y: 71, kind: 'building' },
    'Central Library': { x: 497, y: 88, kind: 'building' },
    'Main Auditorium': { x: 688, y: 105, kind: 'building' },
    'Cafeteria': { x: 188, y: 218, kind: 'building' },
    'Computing Lab': { x: 402, y: 220, kind: 'building' },
    'Sports Complex': { x: 626, y: 224, kind: 'building' },
    'Student Hostel': { x: 107, y: 356, kind: 'building' },
    'Innovation Center': { x: 333, y: 357, kind: 'building' },
    'South Gate': { x: 592, y: 361, kind: 'gate' }
  };

  const graph = {
    'North Gate': ['Admin Block', 'Cafeteria'],
    'Admin Block': ['North Gate', 'Central Library', 'Cafeteria', 'Computing Lab'],
    'Central Library': ['Admin Block', 'Main Auditorium', 'Computing Lab'],
    'Main Auditorium': ['Central Library', 'Sports Complex'],
    'Cafeteria': ['North Gate', 'Admin Block', 'Student Hostel', 'Innovation Center'],
    'Computing Lab': ['Admin Block', 'Central Library', 'Sports Complex', 'Innovation Center'],
    'Sports Complex': ['Main Auditorium', 'Computing Lab', 'South Gate'],
    'Student Hostel': ['Cafeteria', 'Innovation Center'],
    'Innovation Center': ['Cafeteria', 'Computing Lab', 'Student Hostel', 'South Gate'],
    'South Gate': ['Sports Complex', 'Innovation Center']
  };

  const elements = {
    source: document.getElementById('source-select'),
    destination: document.getElementById('destination-select'),
    find: document.getElementById('find-route'),
    next: document.getElementById('step-route'),
    reset: document.getElementById('reset-route'),
    speed: document.getElementById('speed-select'),
    message: document.getElementById('route-message'),
    status: document.getElementById('search-status'),
    length: document.getElementById('path-length'),
    time: document.getElementById('execution-time'),
    visitedCount: document.getElementById('visited-count'),
    route: document.getElementById('result-route'),
    mapEdges: document.getElementById('map-edges'),
    mapNodes: document.getElementById('map-nodes'),
    activity: document.getElementById('activity-log'),
    queue: document.getElementById('queue-items'),
    visited: document.getElementById('visited-items'),
    visitedTotal: document.getElementById('visited-total')
  };

  let search = null;
  let timer = null;
  let exploredEdges = new Set();
  let routeEdges = new Set();
  let nextMapSelection = 'source';

  function escapeXml(value) {
    return String(value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char];
    });
  }

  function edgeKey(left, right) {
    return [left, right].sort().join('|');
  }

  function renderMap() {
    elements.mapEdges.innerHTML = '';
    elements.mapNodes.innerHTML = '';

    for (const [from, neighbors] of Object.entries(graph)) {
      for (const to of neighbors) {
        if (from.localeCompare(to) > 0) continue;
        const a = locations[from];
        const b = locations[to];
        const key = edgeKey(from, to);
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
        line.setAttribute('x1', a.x);
        line.setAttribute('y1', a.y);
        line.setAttribute('x2', b.x);
        line.setAttribute('y2', b.y);
        line.setAttribute('class', `map-edge${exploredEdges.has(key) ? ' is-explored' : ''}${routeEdges.has(key) ? ' is-route' : ''}`);
        line.setAttribute('data-edge', key);
        elements.mapEdges.appendChild(line);
      }
    }

    for (const [name, point] of Object.entries(locations)) {
      const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      const classes = ['map-node'];
      if (search && search.visited.has(name)) classes.push('is-visited');
      if (search && search.current === name && search.status === 'searching') classes.push('is-current');
      if (elements.source.value === name) classes.push('is-start');
      if (elements.destination.value === name) classes.push('is-destination');
      if (search && search.path && search.path.includes(name)) classes.push('is-route');
      group.setAttribute('class', classes.join(' '));
      group.setAttribute('transform', `translate(${point.x} ${point.y})`);
      group.setAttribute('tabindex', '0');
      group.setAttribute('role', 'button');
      group.setAttribute('aria-label', `${name}; select as starting point`);
      group.innerHTML = '<circle class="node-halo" r="20"></circle><circle class="node-core" r="9"></circle><circle class="node-center" r="2.5"></circle>';
      const label = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      label.setAttribute('class', 'node-label');
      label.setAttribute('text-anchor', 'middle');
      label.setAttribute('y', point.y < 115 ? '27' : '-17');
      label.textContent = name;
      group.appendChild(label);
      group.addEventListener('click', () => selectLocation(name));
      group.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectLocation(name);
        }
      });
      elements.mapNodes.appendChild(group);
    }
  }

  function selectLocation(name) {
    elements[nextMapSelection].value = name;
    nextMapSelection = nextMapSelection === 'source' ? 'destination' : 'source';
    resetSearch(true);
    renderMap();
  }

  function populateSelects() {
    const names = Object.keys(locations);
    for (const select of [elements.source, elements.destination]) {
      for (const name of names) {
        const option = document.createElement('option');
        option.value = name;
        option.textContent = name;
        select.appendChild(option);
      }
    }
    elements.source.value = 'North Gate';
    elements.destination.value = 'South Gate';
  }

  function setMessage(text, kind) {
    elements.message.textContent = text;
    elements.message.className = `route-message${kind ? ` is-${kind}` : ''}`;
  }

  function setStatus(text, kind) {
    elements.status.textContent = text;
    elements.status.className = `status-pill${kind ? ` is-${kind}` : ''}`;
  }

  function appendActivity(stepNumber, title, detail) {
    const empty = elements.activity.querySelector('.empty-activity');
    if (empty) empty.remove();
    const entry = document.createElement('div');
    entry.className = 'activity-entry';
    const number = document.createElement('span');
    number.className = 'activity-step';
    number.textContent = String(stepNumber).padStart(2, '0');
    const text = document.createElement('span');
    text.className = 'activity-text';
    text.textContent = title;
    const note = document.createElement('span');
    note.className = 'activity-detail';
    note.textContent = detail;
    entry.append(number, text, note);
    elements.activity.appendChild(entry);
    elements.activity.scrollTop = elements.activity.scrollHeight;
  }

  function renderQueueAndVisited() {
    if (!search) {
      elements.queue.innerHTML = '<span class="queue-empty">Queue is empty</span>';
      elements.visited.innerHTML = '<span class="queue-empty">No nodes visited yet</span>';
      elements.visitedTotal.textContent = '0';
      elements.visitedCount.textContent = '0';
      return;
    }
    const pending = search.pending;
    elements.queue.innerHTML = pending.length
      ? pending.map((name, index) => `<span class="queue-token${index === 0 ? ' is-front' : ''}">${escapeXml(name)}</span>`).join('')
      : '<span class="queue-empty">Queue is empty</span>';
    const visited = [...search.visited];
    elements.visited.innerHTML = visited.length
      ? visited.map(name => `<span class="visited-token">${escapeXml(name)}</span>`).join('')
      : '<span class="queue-empty">No nodes visited yet</span>';
    elements.visitedTotal.textContent = String(visited.length);
    elements.visitedCount.textContent = String(visited.length);
  }

  function renderResult() {
    if (!search) return;
    elements.time.textContent = search.executionTime === null ? '—' : search.executionTime.toFixed(3);

    if (search.status === 'found') {
      elements.length.textContent = String(search.path.length - 1);
      elements.route.innerHTML = search.path.map((name, index) =>
        `${index ? '<span class="route-arrow" aria-hidden="true">→</span>' : ''}<span class="route-chip">${escapeXml(name)}</span>`
      ).join('');
      routeEdges = new Set(search.path.slice(1).map((name, index) => edgeKey(search.path[index], name)));
      setStatus('ROUTE FOUND', 'complete');
      setMessage(`Shortest route found across ${search.path.length - 1} walkway${search.path.length === 2 ? '' : 's'}.`, 'success');
    } else if (search.status === 'unreachable') {
      elements.length.textContent = '—';
      elements.route.innerHTML = '';
      setStatus('NO ROUTE', 'error');
      setMessage('No route exists between these locations in the campus graph.', 'error');
    } else {
      setStatus('SEARCHING', 'searching');
      setMessage(`Exploring from ${search.start} to ${search.goal}…`);
    }
    elements.next.disabled = search.status !== 'searching';
    renderQueueAndVisited();
    renderMap();
  }

  function advanceSearch() {
    if (!search || search.status !== 'searching') return;
    const event = search.step();
    if (event.current) {
      for (const neighbor of graph[event.current] || []) {
        if (search.parent.get(neighbor) === event.current) {
          exploredEdges.add(edgeKey(event.current, neighbor));
        }
      }
      const added = event.discovered.length ? `enqueued ${event.discovered.join(', ')}` : 'no new neighbors';
      appendActivity(search.visitedOrder.length, `Explored ${event.current}`, added);
    }
    if (search.status === 'found') {
      appendActivity(search.visitedOrder.length + 1, `Destination found: ${search.goal}`, `path has ${search.path.length - 1} edge${search.path.length === 2 ? '' : 's'}`);
    } else if (search.status === 'unreachable') {
      appendActivity(search.visitedOrder.length + 1, 'Search complete', 'no path exists');
    }
    renderResult();
    if (search.status !== 'searching') stopAnimation();
  }

  function stopAnimation() {
    if (timer !== null) {
      window.clearInterval(timer);
      timer = null;
    }
  }

  function startAnimation() {
    stopAnimation();
    timer = window.setInterval(advanceSearch, Number(elements.speed.value));
  }

  function startSearch() {
    stopAnimation();
    resetSearch(false);
    try {
      search = new CampusBFS.BfsSearch(graph, elements.source.value, elements.destination.value);
    } catch (error) {
      setStatus('ERROR', 'error');
      setMessage(error.message || 'Unable to start the route search.', 'error');
      return;
    }
    elements.activity.innerHTML = '';
    exploredEdges = new Set();
    routeEdges = new Set();

    if (search.status === 'found') {
      elements.length.textContent = '0';
      elements.route.innerHTML = `<span class="route-chip">${escapeXml(search.start)}</span>`;
      setStatus('ROUTE FOUND', 'complete');
      setMessage('You are already at your destination.', 'success');
      elements.next.disabled = true;
      appendActivity(1, 'Start is the destination', 'path has 0 edges');
      renderQueueAndVisited();
      renderMap();
      elements.time.textContent = search.executionTime.toFixed(3);
      return;
    }

    appendActivity(1, `Search started: ${search.start}`, 'initialized queue and visited set');
    setStatus('SEARCHING', 'searching');
    setMessage(`Exploring from ${search.start} to ${search.goal}…`);
    renderResult();
    startAnimation();
  }

  function resetSearch(clearMessage) {
    stopAnimation();
    search = null;
    exploredEdges = new Set();
    routeEdges = new Set();
    elements.length.textContent = '—';
    elements.time.textContent = '—';
    elements.route.innerHTML = '';
    elements.activity.innerHTML = '<div class="empty-activity"><span aria-hidden="true">⌁</span><p>Your BFS traversal will appear here.</p><small>Start a search to watch the queue expand.</small></div>';
    elements.next.disabled = true;
    setStatus('READY');
    renderQueueAndVisited();
    if (clearMessage !== false) setMessage('Choose a start and destination to begin your search.');
    renderMap();
  }

  elements.find.addEventListener('click', startSearch);
  elements.next.addEventListener('click', advanceSearch);
  elements.reset.addEventListener('click', () => resetSearch(true));
  elements.speed.addEventListener('change', () => {
    if (search && search.status === 'searching' && timer !== null) startAnimation();
  });
  elements.source.addEventListener('change', () => { nextMapSelection = 'source'; resetSearch(true); });
  elements.destination.addEventListener('change', () => { nextMapSelection = 'source'; resetSearch(true); });

  populateSelects();
  renderMap();
  renderQueueAndVisited();
}());
