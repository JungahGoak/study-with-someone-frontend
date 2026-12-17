import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { setImmediate as tick } from 'node:timers/promises';
import { transformWithEsbuild } from 'vite';

const source = await readFile(new URL('../src/services/webrtc.ts', import.meta.url), 'utf8');
const { code } = await transformWithEsbuild(source, 'webrtc.ts');
const { WebRTCService } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

function setup() {
  let socket, resolveCamera, requests = 0;
  const peers = [];
  const raw = { kind: 'video', stopped: false, stop() { this.stopped = true; } };
  const stream = { getTracks: () => [raw], getVideoTracks: () => [raw] };
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {
    mediaDevices: { getUserMedia() {
      requests++;
      return new Promise(resolve => { resolveCamera = () => resolve(stream); });
    } }
  } });
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    constructor() { socket = this; }
    close() { this.readyState = 3; queueMicrotask(() => this.onclose()); }
    send() {}
  };
  globalThis.RTCSessionDescription = class { constructor(init) { Object.assign(this, init); } };
  globalThis.RTCPeerConnection = class {
    constructor() { peers.push(this); }
    addTrack(track) {
      this.sender = { track, replaceTrack(t) { this.track = t; } };
      return this.sender;
    }
    addTransceiver() { return { sender: this.addTrack(null) }; }
    createOffer() { return { type: 'offer', sdp: 'test' }; }
    createAnswer() { return { type: 'answer', sdp: 'test' }; }
    setLocalDescription(description) { this.localDescription = description; }
    setRemoteDescription(description) { this.remoteDescription = description; }
    close() { this.closed = true; }
  };
  const service = new WebRTCService({
    onLocalStream() {}, onConnectionStateChange() {}, onRoleAssigned() {}, onPeerLeft() {}
  });
  const connected = service.connect('wss://example.invalid');
  socket.onopen();
  const signal = async msg => {
    socket.onmessage({ data: JSON.stringify(msg) });
    await tick();
  };
  return { service, peers, raw, connected, signal, socket,
    grant: () => resolveCamera(), count: () => requests,
    publish: targetId => signal({ type: 'PUBLISH', targetId }) };
}

test('rematch preserves filter until explicitly disabled', async () => {
  const c = setup();
  c.grant();
  await c.connected;
  await c.publish('first');
  const canvas = { kind: 'video' };
  await c.service.replaceVideoTrack(canvas);
  await c.publish('second');
  assert.equal(c.peers.at(-1).sender.track, canvas);
  await c.service.replaceVideoTrack(c.raw);
  assert.equal(c.peers.at(-1).sender.track, c.raw);
});

test('paused before matching never attaches camera on match', async () => {
  const c = setup();
  c.grant();
  await c.connected;
  await c.service.replaceVideoTrack(null);
  await c.publish('first');
  assert.equal(c.peers[0].sender.track, null);
});

test('disconnect stops late camera stream', async () => {
  const c = setup();
  c.service.disconnect();
  c.grant();
  await Promise.allSettled([c.connected]);
  await tick();
  assert.equal(c.raw.stopped, true);
  assert.equal(c.service.getLocalStream(), null);
});

test('opening and publishing share one pending camera request', async () => {
  const c = setup();
  await c.publish('first');
  assert.equal(c.count(), 1);
  c.grant();
  await c.connected;
  await tick();
  assert.equal(c.peers.length, 1);
});

test('unassigned answer cannot change the publisher connection', async () => {
  const c = setup();
  c.grant();
  await c.connected;
  await c.publish('assigned');
  const answer = { type: 'ANSWER', data: JSON.stringify({ sdp: 'test' }) };
  await c.signal({ ...answer, myId: 'other' });
  assert.equal(c.peers[0].remoteDescription, undefined);
  await c.signal({ ...answer, myId: 'assigned' });
  assert.equal(c.peers[0].remoteDescription.type, 'answer');
});

test('failed filter replacement closes the sender and camera', async () => {
  const c = setup();
  c.grant();
  await c.connected;
  await c.publish('first');
  c.peers[0].sender.replaceTrack = async () => { throw new Error('replacement failed'); };
  await assert.rejects(c.service.replaceVideoTrack(null), /replacement failed/);
  assert.equal(c.peers[0].closed, true);
  assert.equal(c.raw.stopped, true);
});

test('an early offer waits for a matching subscription', async () => {
  const c = setup();
  c.grant();
  await c.connected;
  await c.signal({ type: 'OFFER', myId: 'peer', data: JSON.stringify({ sdp: 'offer' }) });
  assert.equal(c.peers.length, 0);
  await c.signal({ type: 'SUBSCRIBE', targetId: 'peer' });
  assert.equal(c.peers[0].remoteDescription.type, 'offer');
  assert.equal(c.peers[0].localDescription.type, 'answer');
});
