import base64
import io

import numpy as np
from scipy.io.wavfile import write

from smstools.models import stft

MAX_POINTS = 2000
MAX_FRAMES = 1000
MAX_BINS = 1024
DB_RANGE = 100.0


def _b64(data: bytes) -> str:
    return base64.b64encode(data).decode("ascii")


def wav_b64(y: np.ndarray, fs: int) -> str:
    """Encode a float signal in [-1, 1] as a base64 int16 WAV."""
    y = np.clip(np.nan_to_num(np.asarray(y, dtype=float)), -1.0, 1.0)
    buf = io.BytesIO()
    write(buf, int(fs), np.int16(y * 32767))
    return _b64(buf.getvalue())


def waveform(x: np.ndarray, fs: int) -> dict:
    """Min/max envelope of x with at most MAX_POINTS points."""
    n = min(MAX_POINTS, x.size)
    if n == 0:
        return {"t": [], "min": [], "max": []}
    starts = np.linspace(0, x.size, n, endpoint=False).astype(int)
    return {
        "t": np.round(starts / fs, 5).tolist(),
        "min": np.round(np.minimum.reduceat(x, starts), 4).tolist(),
        "max": np.round(np.maximum.reduceat(x, starts), 4).tolist(),
    }


def spectrogram(x: np.ndarray, fs: int, w: np.ndarray, N: int, H: int) -> dict:
    """STFT magnitude (dB) quantized to uint8, capped in frames and bins."""
    mX, _ = stft.stftAnal(x, w, N, H)
    frame_step = max(1, -(-mX.shape[0] // MAX_FRAMES))
    bin_step = max(1, -(-mX.shape[1] // MAX_BINS))
    mX = np.nan_to_num(mX[::frame_step, ::bin_step], neginf=-DB_RANGE)
    db_max = float(np.ceil(mX.max())) if mX.size else 0.0
    db_min = db_max - DB_RANGE
    q = np.round((np.clip(mX, db_min, db_max) - db_min) / DB_RANGE * 255)
    return {
        "b64": _b64(q.astype(np.uint8).tobytes()),
        "frames": int(mX.shape[0]),
        "bins": int(mX.shape[1]),
        "dbMin": db_min,
        "dbMax": db_max,
        "hop": H * frame_step,
        "binStep": bin_step,
        "fs": fs,
        "N": N,
    }


def tracks(freq: np.ndarray) -> dict:
    """Per-track frequency lists over frames; 0 Hz becomes null."""
    return {
        "freq": [
            [None if v == 0 else round(float(v), 2) for v in track]
            for track in np.nan_to_num(freq).T
            if np.any(track)
        ]
    }


def f0_list(f0: np.ndarray) -> list:
    return [None if v == 0 else round(float(v), 2) for v in np.nan_to_num(f0)]


def envelope(env: np.ndarray) -> list:
    return np.round(np.nan_to_num(env), 1).tolist()
