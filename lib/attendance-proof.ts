export interface AttendanceProof {
  latitude: number;
  longitude: number;
  accuracy: number;
  photo: string;
}

const MAX_PHOTO_BYTES = 5 * 1024;

function getLocation() {
  return new Promise<GeolocationPosition>((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("This browser does not support location."));
    navigator.geolocation.getCurrentPosition(
      resolve,
      (error) => {
        const messages: Record<number, string> = {
          1: "Allow location access to record attendance.",
          2: "Location is unavailable. Please enable GPS and try again.",
          3: "Location request timed out. Please try again.",
        };
        reject(new Error(messages[error.code] || "Could not get your location."));
      },
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    );
  });
}

async function capturePhoto(stream: MediaStream) {
  const video = document.createElement("video");
  video.srcObject = stream;
  video.muted = true;
  video.playsInline = true;
  await video.play();
  if (!video.videoWidth) {
    await new Promise<void>((resolve, reject) => {
      const timer = window.setTimeout(() => reject(new Error("Camera did not start. Please try again.")), 8000);
      video.onloadedmetadata = () => { window.clearTimeout(timer); resolve(); };
    });
  }

  let best: { photo: string; bytes: number } | null = null;
  for (const maxDimension of [320, 256, 192, 160, 128, 96, 64]) {
    const scale = Math.min(1, maxDimension / Math.max(video.videoWidth, video.videoHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
    canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Could not capture the attendance photo.");
    context.drawImage(video, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.7, 0.55, 0.4, 0.3, 0.2, 0.1, 0.05]) {
      const photo = canvas.toDataURL("image/jpeg", quality);
      const bytes = new TextEncoder().encode(photo).byteLength;
      if (bytes <= MAX_PHOTO_BYTES && (!best || bytes > best.bytes)) best = { photo, bytes };
    }
  }
  if (best) return best.photo;
  throw new Error("Could not compress the attendance photo below 5 KB. Try again in better lighting.");
}

export async function captureAttendanceProof(): Promise<AttendanceProof> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("Camera access needs a supported browser and a secure HTTPS connection.");
  }
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
  try {
    const position = await getLocation();
    const photo = await capturePhoto(stream);
    return {
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
      accuracy: position.coords.accuracy,
      photo,
    };
  } finally {
    stream.getTracks().forEach((track) => track.stop());
  }
}
