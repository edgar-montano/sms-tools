import io
import json

import numpy as np
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from scipy.io import wavfile

from smstools.gui import payload, specs
from smstools.models import utilFunctions as UF

MAX_SECONDS = 30

app = FastAPI(title="sms-tools GUI")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(ValueError)
def _value_error(_, exc: ValueError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"detail": str(exc)})


def _read_wav(data: bytes) -> tuple[int, np.ndarray]:
    try:
        fs, x = wavfile.read(io.BytesIO(data))
    except Exception as exc:
        raise HTTPException(422, f"Could not read WAV file: {exc}")
    if x.dtype.name not in UF.norm_fact:
        raise HTTPException(422, f"Unsupported WAV sample type: {x.dtype}")
    if x.shape[0] / fs > MAX_SECONDS:
        raise HTTPException(413, f"Input longer than {MAX_SECONDS} s")
    x = x / UF.norm_fact[x.dtype.name]
    if x.ndim > 1:
        x = x.mean(axis=1)
    return int(fs), x.astype(np.float32)


@app.get("/api/models")
def get_models() -> list[dict]:
    return specs.list_models()


@app.post("/api/analyze/{model}")
def analyze(
    model: str, file: UploadFile = File(...), params: str = Form("{}")
) -> dict:
    if model not in specs.MODELS:
        raise HTTPException(404, f"Unknown model: {model}")
    try:
        raw = json.loads(params)
    except json.JSONDecodeError as exc:
        raise HTTPException(422, f"params is not valid JSON: {exc}")
    p = specs.resolve_params(model, raw)
    fs, x = _read_wav(file.file.read())
    w = specs.make_window(p)
    result = specs.run_model(model, x, fs, w, p)

    audio = {
        "input": payload.wav_b64(x, fs),
        "output": payload.wav_b64(result["y"], fs),
    }
    for name, signal in result["components"].items():
        audio[name] = payload.wav_b64(signal, fs)
    out = {
        "fs": fs,
        "duration": x.size / fs,
        "waveform": payload.waveform(x, fs),
        "spectrogram": payload.spectrogram(x, fs, w, p["N"], p["H"]),
        "audio": audio,
    }
    if "tracks" in result:
        out["tracks"] = payload.tracks(result["tracks"])
    if "f0" in result:
        out["f0"] = payload.f0_list(result["f0"])
    if "stocEnv" in result:
        out["stocEnv"] = payload.envelope(result["stocEnv"])
    return out
