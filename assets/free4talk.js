/**
 * Free4Talk External App Client + Seamless Standalone / Multi-Tab Local Sandbox
 *
 * Strictly adheres to Free4Talk Integration-Protocol.md:
 * - Validates event.source === window.parent && event.origin === PARENT_ORIGIN
 * - Sends CMD=READY once after registering message listener
 * - Handles ME, PARTICIPANT_LIST, DISPLAY_MODE, READY, MESSAGE
 * - Sends TCP & UDP messages using pipe-separated participant IDs (`id1|id2`)
 * - Renders participant names/avatars via external-app-client.html iframe (cached per id)
 * - Falls back automatically to Local/BroadcastChannel Sandbox when opened outside Free4Talk
 */
(function (root) {
  const tr = globalThis.JamHeroI18n?.text || (s => s);
  const JH = (root.JamHero = root.JamHero || {});

  const COMMAND = {
    ME: 'ME',
    PARTICIPANT_LIST: 'PARTICIPANT_LIST',
    DISPLAY_MODE: 'DISPLAY_MODE',
    READY: 'READY',
    MESSAGE: 'MESSAGE',
  };

  const PROTOCOL = {
    TCP: 'TCP',
    UDP: 'UDP',
  };

  function createFree4TalkBridge() {
    const isBrowser = typeof window !== 'undefined';
    const hasParent = isBrowser && window.parent && window.parent !== window;
    const isDEV = isBrowser && window.location.href.indexOf('http://localhost:3456/') === 0;
    const PARENT_ORIGIN = isDEV ? 'http://localhost:6969' : 'https://www.free4talk.com';

    let mode = 'pending'; // 'free4talk' | 'local'
    let readySent = false;
    let me = { id: '', role: '' };
    let initialized = false;
    let serverList = [];
    let confirmedOwner = '';
    const roleOf = value => {
      const role = String(value ?? '').trim().toUpperCase();
      return role === 'HOST' ? 'OWNER' : role;
    };
    const idOf = id => String(id ?? '').trim();

    function refreshParticipants(from) {
      const members = new Map();
      for (const p of serverList) {
        const id = idOf(typeof p === 'object' ? p?.id : p);
        if (!id || id.includes('|')) continue;
        const role = roleOf(p?.role);
        if (members.get(id)?.role !== 'OWNER') members.set(id, {id,role});
      }
      // Some snapshots contain only the other participants. ME is authoritative for our identity.
      if (me.id && !members.has(me.id)) members.set(me.id, {...me});
      const listedOwner = [...members.values()].find(p => p.role === 'OWNER');
      confirmedOwner = listedOwner?.id || (me.role === 'OWNER' ? me.id : '') ||
        (members.has(confirmedOwner) ? confirmedOwner : '');
      participantList = [...members.values()].map(p => ({
        id:p.id, role:p.id === confirmedOwner ? 'OWNER' : 'GUEST'
      }));
      pruneProfileCache();
      if (initialized) emit('participantList', {from,data:participantList});
    }
    let participantList = [];
    let displayMode = 'NORMAL';
    let localBc = null;
    let localPeers = new Map(); // id -> { id, role, ts }
    let localHeartbeat = null;


    // Cache Free4Talk profile iframe nodes so DOM re-renders NEVER cause reload flicker
    const profileIframeCache = new Map();

    const listeners = {
      me: [],
      participantList: [],
      displayMode: [],
      ready: [],
      message: [],
      modeChange: [],
    };

    function emit(eventName, detail) {
      const list = listeners[eventName] || [];
      for (const fn of list) {
        try {
          fn(detail);
        } catch (err) {
          console.error('[JamHero Free4Talk listener error]', eventName, err);
        }
      }
    }

    function on(eventName, fn) {
      if (!listeners[eventName]) listeners[eventName] = [];
      listeners[eventName].push(fn);
      return () => {
        listeners[eventName] = listeners[eventName].filter((f) => f !== fn);
      };
    }

    function postToParent(payload) {
      if (!hasParent) return;
      try {
        window.parent.postMessage(payload, PARENT_ORIGIN);
      } catch (err) {
        console.warn('[JamHero] postMessage failed:', err);
      }
    }

    function handleParentMessage(event) {
      if (!hasParent) return;
      if (event.source !== window.parent) return;
      if (event.origin !== PARENT_ORIGIN) return;

      const msg = event.data;
      if (!msg || typeof msg !== 'object') return;

      if (!Object.values(COMMAND).includes(msg.cmd)) return;
      if (mode !== 'free4talk') {
        mode = 'free4talk';
        teardownLocalSandbox();
        emit('modeChange', { mode });
      }

      const { from, data } = msg;
      switch (msg.cmd) {
        case COMMAND.ME:
          if (!idOf(data?.id)) return;
          me = {id:idOf(data.id),role:roleOf(data.role)};
          if (initialized) emit('me', {from,data:me});
          refreshParticipants(from);
          break;
        case COMMAND.PARTICIPANT_LIST:
          if (!Array.isArray(data)) return;
          serverList = data;
          refreshParticipants(from);
          break;
        case COMMAND.DISPLAY_MODE:
          displayMode = data === 'MINIMIZED' ? 'MINIMIZED' : 'NORMAL';
          if (initialized) emit('displayMode', {from,data:displayMode});
          break;
        case COMMAND.READY:
          if (initialized || !me.id) return;
          initialized = true;
          emit('me', {from,data:me});
          emit('displayMode', {from,data:displayMode});
          emit('ready', {from,data});
          emit('participantList', {from,data:participantList});
          break;
        case COMMAND.MESSAGE:
          if (initialized && idOf(from) && idOf(from)!==me.id)
            emit('message', {from:idOf(from),data});
          break;
        default:
          break;
      }
    }

    function pruneProfileCache() {
      const activeIds = new Set(participantList.map((p) => p.id));
      for (const key of profileIframeCache.keys()) {
        const id = key.split('|')[1];
        if (!activeIds.has(id)) {
          profileIframeCache.delete(key);
        }
      }
    }

    // =========================================================================
    // Local Sandbox Fallback (when opened directly outside Free4Talk for testing)
    // Supports single-tab testing AND 2+ tab live local multiplayer via BroadcastChannel!
    // =========================================================================
    function startLocalSandbox() {
      if (mode === 'free4talk' || mode === 'local') return;
      mode = 'local';
      emit('modeChange', { mode });

      const tabId = 'local-' + Math.random().toString(36).slice(2, 8);
      const joinedAt = Date.now();
      me = { id: tabId, role: 'OWNER' };
      localPeers.set(tabId, { id: tabId, joinedAt, ts: Date.now() });

      function recomputeLocalList() {
        const now = Date.now();
        for (const [id, info] of localPeers.entries()) {
          if (id !== tabId && now - info.ts > 4500) {
            localPeers.delete(id);
          }
        }
        const sorted = Array.from(localPeers.values()).sort((a, b) =>
          a.joinedAt !== b.joinedAt ? a.joinedAt - b.joinedAt : a.id.localeCompare(b.id)
        );
        const ownerId = sorted.length ? sorted[0].id : tabId;
        const newRole = tabId === ownerId ? 'OWNER' : 'GUEST';
        const roleChanged = me.role !== newRole;
        me = { id: tabId, role: newRole };
        participantList = sorted.map((p) => ({
          id: p.id,
          role: p.id === ownerId ? 'OWNER' : 'GUEST',
        }));
        if (roleChanged) emit('me', { from: 'local', data: me });
        emit('participantList', { from: 'local', data: participantList });
      }

      if (isBrowser && typeof BroadcastChannel !== 'undefined') {
        try {
          localBc = new BroadcastChannel('jamhero_local_room_v1');
          localBc.onmessage = (ev) => {
            const msg = ev.data;
            if (!msg || typeof msg !== 'object') return;
            if (msg.sys === 'PING' && msg.id !== tabId) {
              const existed = localPeers.has(msg.id);
              localPeers.set(msg.id, { id: msg.id, joinedAt: msg.joinedAt, ts: Date.now() });
              if (!existed) {
                localBc.postMessage({ sys: 'PING', id: tabId, joinedAt });
                recomputeLocalList();
              }
            } else if (msg.sys === 'LEAVE' && msg.id !== tabId) {
              if (localPeers.delete(msg.id)) recomputeLocalList();
            } else if (msg.sys === 'MSG' && msg.from !== tabId) {
              const targets = String(msg.to || '').split('|');
              if (targets.includes(tabId)) {
                emit('message', { from: msg.from, data: msg.data });
              }
            }
          };
          localBc.postMessage({ sys: 'PING', id: tabId, joinedAt });
          localHeartbeat = setInterval(() => {
            if (localBc) localBc.postMessage({ sys: 'PING', id: tabId, joinedAt });
            recomputeLocalList();
          }, 1500);
          window.addEventListener('beforeunload', () => {
            try {
              if (localBc) localBc.postMessage({ sys: 'LEAVE', id: tabId });
            } catch (_) {}
          });
        } catch (_) {}
      }

      participantList = [{ id: tabId, role: 'OWNER' }];
      displayMode = 'NORMAL';
      emit('me', { from: 'local', data: me });
      emit('participantList', { from: 'local', data: participantList });
      emit('displayMode', { from: 'local', data: displayMode });
      emit('ready', { from: 'local', data: null });
    }

    function teardownLocalSandbox() {
      if (localHeartbeat) {
        clearInterval(localHeartbeat);
        localHeartbeat = null;
      }
      if (localBc) {
        try { localBc.close(); } catch (_) {}
        localBc = null;
      }
      localPeers.clear();
    }

    function sendReady() {
      if (readySent) return;
      readySent = true;
      if (isBrowser) {
        window.addEventListener('message', handleParentMessage);
      }
      if (hasParent) {
        postToParent({ cmd: COMMAND.READY });
        // An embedded room can take longer than 700 ms to answer.
        // Never mix its identity or ready state with another stand-alone tab.
      } else {
        startLocalSandbox();
      }
    }

    function sendMessage(to, data, { protocol = PROTOCOL.TCP } = {}) {
      const list = (Array.isArray(to) ? to : String(to || '').split('|'))
        .map((id) => String(id).trim())
        .filter((id) => id && id !== me.id);
      if (!list.length) return false;
      const targetStr = list.join('|');

      if (mode === 'free4talk') {
        postToParent({
          cmd: COMMAND.MESSAGE,
          protocol,
          to: targetStr,
          data,
        });
        return true;
      }
      if (mode === 'local' && localBc) {
        localBc.postMessage({ sys: 'MSG', protocol, from: me.id, to: targetStr, data });
        return true;
      }
      return false;
    }

    function sendTcpMessage(to, data) {
      return sendMessage(to, data, { protocol: PROTOCOL.TCP });
    }

    function sendUdpMessage(to, data) {
      return sendMessage(to, data, { protocol: PROTOCOL.UDP });
    }

    function broadcastTcp(data) {
      const others = participantList.map((p) => p.id).filter((id) => id !== me.id);
      return sendTcpMessage(others, data);
    }

    function broadcastUdp(data) {
      const others = participantList.map((p) => p.id).filter((id) => id !== me.id);
      return sendUdpMessage(others, data);
    }

    /**
     * Returns an official Free4Talk profile iframe (cached to avoid reload flicker)
     * or a crisp local avatar/name placeholder when running in Standalone Local Sandbox.
     */
    function getProfileElement(type, id, styleOpts = {}) {
      const cacheKey = `${type}|${id}|${styleOpts.width || ''}|${styleOpts.height || ''}|${styleOpts.fontSize || ''}|${styleOpts.color || ''}`;

      if (mode === 'free4talk' && id!=='bot-partner') {
        let cached = profileIframeCache.get(cacheKey);
        if (cached) return cached;

        const params = new URLSearchParams();
        params.set('type', type);
        params.set('id', id);
        const allowed = [
          'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing',
          'color', 'textAlign', 'textDecoration', 'textDecorationColor', 'textDecorationStyle',
          'textDecorationThickness', 'textUnderlineOffset', 'textTransform', 'textShadow',
          'whiteSpace', 'wordBreak', 'overflowWrap', 'textOverflow',
          'width', 'height', 'minWidth', 'minHeight', 'maxWidth', 'maxHeight', 'overflow',
        ];
        for (const k of allowed) {
          if (styleOpts[k]) params.set(k, styleOpts[k]);
        }

        const iframe = document.createElement('iframe');
        iframe.src = `${PARENT_ORIGIN}/external-app-client.html?${params.toString()}`;
        iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
        iframe.className = `f4t-profile-iframe f4t-${type}`;
        iframe.style.border = 'none';
        iframe.style.background = 'transparent';
        iframe.style.pointerEvents = 'none';
        iframe.style.display = 'block';
        if (styleOpts.width) iframe.style.width = styleOpts.width;
        if (styleOpts.height) iframe.style.height = styleOpts.height;
        profileIframeCache.set(cacheKey, iframe);
        return iframe;
      }

      // Local sandbox placeholder matching the exact JamHero aesthetic
      const idx = id==='bot-partner'?1:Math.max(0, participantList.findIndex((p) => p.id === id));
      const names = [tr('Kai (Bạn)'), 'Mika (Tab 2)', 'Rin (Tab 3)', 'Sora', 'Leo'];
      const faces = ['9% 16%', '31% 20%', '57% 22%', '82% 20%'];
      if (type === 'avatar') {
        const div = document.createElement('div');
        div.className = 'avatar';
        div.style.setProperty('--face', faces[idx % faces.length]);
        if (styleOpts.width) div.style.width = styleOpts.width;
        if (styleOpts.height) div.style.height = styleOpts.height;
        return div;
      }
      const span = document.createElement('span');
      span.className = 'name';
      span.textContent = id === 'bot-partner'
        ? 'Mika (AI)'
        : id === me.id
          ? tr('Bạn')
          : names[idx % names.length] || id.slice(0, 10);
      return span;
    }

    /**
     * Effective Host resolution:
     * Free4Talk does not auto-transfer OWNER when the original OWNER closes the app.
     * If no participant currently has role === 'OWNER', elect the deterministic first participant ID
     * as app-level session host so the room can keep playing seamlessly!
     */
    function getEffectiveHostId() {
      const realOwner = participantList.find((p) => p.role === 'OWNER');
      if (realOwner) return realOwner.id;
      if (!participantList.length) return me.id;
      const sorted = participantList.map((p) => p.id).sort();
      return sorted[0];
    }

    function isEffectiveHost() {
      return Boolean(me.id) && me.id === getEffectiveHostId();
    }

    function hasRealOwner() {
      return participantList.some((p) => p.role === 'OWNER');
    }

    return {
      COMMAND,
      PROTOCOL,
      on,
      sendReady,
      sendMessage,
      sendTcpMessage,
      sendUdpMessage,
      broadcastTcp,
      broadcastUdp,
      getProfileElement,
      getEffectiveHostId,
      isEffectiveHost,
      hasRealOwner,
      getState: () => ({ mode, me, participantList, displayMode }),
    };
  }

  JH.createFree4TalkBridge = createFree4TalkBridge;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createFree4TalkBridge, COMMAND, PROTOCOL };
  }
})(typeof window !== 'undefined' ? window : globalThis);
