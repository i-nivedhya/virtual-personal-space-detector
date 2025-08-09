const video = document.getElementById('video');
const canvas = document.getElementById('canvas');
const ctx = canvas.getContext('2d');
const statusText = document.getElementById('status');

// Mood songs for expressions (add more if needed)
const audioMap = {
  happy: new Audio('happy-song.mp3'),
  sad: new Audio('sad-song.mp3'),
  // You can add more moods/songs like neutral, angry etc.
};

let lastEmotion = null;

// Stop all audios
function stopAllAudio() {
  Object.values(audioMap).forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });
}

// Play song for given emotion
function playAudioForEmotion(emotion) {
  stopAllAudio();
  const audio = audioMap[emotion];
  if (audio) {
    audio.play();
  }
}

// Webcam setup
async function setupCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480 },
    audio: false,
  });
  video.srcObject = stream;
  return new Promise(resolve => {
    video.onloadedmetadata = () => resolve(video);
  });
}

// Load models
async function loadModels() {
  statusText.textContent = 'Loading face-api.js models...';
  await faceapi.nets.tinyFaceDetector.loadFromUri('/models');
  await faceapi.nets.faceLandmark68Net.loadFromUri('/models');
  await faceapi.nets.faceExpressionNet.loadFromUri('/models');
  statusText.textContent = 'Models loaded. Starting recognition...';
}

// Detection loop
async function detect() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

  const detection = await faceapi
    .detectSingleFace(video, new faceapi.TinyFaceDetectorOptions())
    .withFaceLandmarks()
    .withFaceExpressions();

  if (detection) {
    const box = detection.detection.box;
    ctx.strokeStyle = 'green';
    ctx.lineWidth = 3;
    ctx.strokeRect(box.x, box.y, box.width, box.height);

    // Find dominant facial expression
    const expressions = detection.expressions;
    const maxScore = Math.max(...Object.values(expressions));
    const dominantEmotion = Object.keys(expressions).find(
      key => expressions[key] === maxScore
    );

    statusText.textContent = `Detected emotion: ${dominantEmotion}`;

    // Play mood song only if emotion changes
    if (dominantEmotion !== lastEmotion) {
      playAudioForEmotion(dominantEmotion);
      lastEmotion = dominantEmotion;
    }
  } else {
    statusText.textContent = 'No face detected.';
    stopAllAudio();
    lastEmotion = null;
  }

  requestAnimationFrame(detect);
}

// Main entry
async function main() {
  await setupCamera();
  video.play();
  canvas.width = 640;
  canvas.height = 480;
  await loadModels();
  detect();
}

main();
