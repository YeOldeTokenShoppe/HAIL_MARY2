// The sound of the /trade lobby: a big room, made from fading noise, so there is no file to load.

let room = null;
export function lobbyRoom(audio) {
  if (room?.sampleRate === audio.sampleRate) return room;
  const length = Math.floor(audio.sampleRate * 2.6);
  room = audio.createBuffer(2, length, audio.sampleRate);
  for (const side of [0, 1]) {
    const wave = room.getChannelData(side);
    for (let i = 0; i < length; i++) wave[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.2;
  }
  return room;
}

// Plays `node` with some of the room around it. The echo fades out by itself after the voice ends.
export function playInRoom(audio, node, amount) {
  const voice = audio.createGain();
  voice.gain.value = 1 - amount / 3; // Leaves space for the echo, so loud words don't crackle.
  node.connect(voice).connect(audio.destination);
  const echo = audio.createConvolver();
  echo.buffer = lobbyRoom(audio);
  const level = audio.createGain();
  level.gain.value = amount;
  node.connect(echo).connect(level).connect(audio.destination);
}
