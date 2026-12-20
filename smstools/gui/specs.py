from typing import Any, Callable

import numpy as np
from scipy.signal import get_window

from smstools.models import (
    dftModel,
    harmonicModel,
    hprModel,
    hpsModel,
    sineModel,
    sprModel,
    spsModel,
    stft,
    stochasticModel,
)
from smstools.models import utilFunctions as UF

SYNTH_N = 512
WINDOWS = ["hamming", "hann", "blackman", "blackmanharris", "bartlett"]

Result = dict[str, Any]
Runner = Callable[[np.ndarray, int, np.ndarray, dict], Result]


def _param(
    name: str,
    label: str,
    type: str,
    default: Any,
    min: float | None = None,
    max: float | None = None,
    step: float | None = None,
    choices: list[str] | None = None,
) -> dict:
    spec = {
        "name": name,
        "label": label,
        "type": type,
        "default": default,
        "min": min,
        "max": max,
        "step": step,
    }
    if choices is not None:
        spec["choices"] = choices
    return spec


COMMON = [
    _param("window", "Window", "choice", "hamming", choices=WINDOWS),
    _param("M", "Window size (M)", "int", 1001, 3, 16385, 2),
    _param("N", "FFT size (N)", "int", 2048, 4, 32768, 1),
    _param("H", "Hop size (H)", "int", 256, 1, 8192, 1),
    _param("t", "Threshold (dB)", "float", -80, -120, 0, 1),
]
STOCHASTIC_COMMON = [
    _param("N", "FFT size (N)", "int", 512, 4, 32768, 1),
    _param("H", "Hop size (H)", "int", 256, 1, 8192, 1),
]
SINE = [
    _param("maxnSines", "Max sines", "int", 100, 1, 500, 1),
    _param("minSineDur", "Min sine duration (s)", "float", 0.01, 0, 2, 0.01),
    _param("freqDevOffset", "Freq dev offset (Hz)", "float", 20, 0, 200, 1),
    _param("freqDevSlope", "Freq dev slope", "float", 0.01, 0, 1, 0.001),
]
HARMONIC = [
    _param("nH", "Harmonics (nH)", "int", 60, 1, 200, 1),
    _param("minf0", "Min f0 (Hz)", "float", 100, 20, 2000, 1),
    _param("maxf0", "Max f0 (Hz)", "float", 800, 20, 5000, 1),
    _param("f0et", "f0 error threshold", "float", 5, 0, 50, 1),
    _param("harmDevSlope", "Harmonic dev slope", "float", 0.01, 0, 1, 0.001),
    _param("minSineDur", "Min sine duration (s)", "float", 0.02, 0, 2, 0.01),
]
STOCHASTIC = [
    _param("stocf", "Stochastic factor", "float", 0.1, 0.01, 1, 0.01)
]


def _run_dft(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    start = max(0, (x.size - w.size) // 2)
    frame = x[start : start + w.size]
    if frame.size < w.size:
        raise ValueError("Signal shorter than window size (M)")
    mX, pX = dftModel.dftAnal(frame, w, p["N"])
    return {"y": dftModel.dftSynth(mX, pX, w.size), "components": {}}


def _run_stft(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    mX, pX = stft.stftAnal(x, w, p["N"], p["H"])
    return {"y": stft.stftSynth(mX, pX, w.size, p["H"]), "components": {}}


def _run_sine(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    tfreq, tmag, tphase = sineModel.sineModelAnal(
        x,
        fs,
        w,
        p["N"],
        p["H"],
        p["t"],
        p["maxnSines"],
        p["minSineDur"],
        p["freqDevOffset"],
        p["freqDevSlope"],
    )
    y = sineModel.sineModelSynth(tfreq, tmag, tphase, SYNTH_N, p["H"], fs)
    return {"y": y, "components": {}, "tracks": tfreq}


def _run_harmonic(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    hfreq, hmag, hphase = harmonicModel.harmonicModelAnal(
        x,
        fs,
        w,
        p["N"],
        p["H"],
        p["t"],
        p["nH"],
        p["minf0"],
        p["maxf0"],
        p["f0et"],
        p["harmDevSlope"],
        p["minSineDur"],
    )
    y = sineModel.sineModelSynth(hfreq, hmag, hphase, SYNTH_N, p["H"], fs)
    return {"y": y, "components": {}, "tracks": hfreq, "f0": hfreq[:, 0]}


def _run_stochastic(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    env = stochasticModel.stochasticModelAnal(
        x, p["H"], p["N"], p["stocf"], fs
    )
    y = stochasticModel.stochasticModelSynth(env, p["H"], p["N"], fs)
    return {"y": y, "components": {}, "stocEnv": env}


def _run_spr(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    tfreq, tmag, tphase, xr = sprModel.sprModelAnal(
        x,
        fs,
        w,
        p["N"],
        p["H"],
        p["t"],
        p["minSineDur"],
        p["maxnSines"],
        p["freqDevOffset"],
        p["freqDevSlope"],
    )
    y, ys = sprModel.sprModelSynth(
        tfreq, tmag, tphase, xr, SYNTH_N, p["H"], fs
    )
    return {
        "y": y,
        "components": {"sines": ys, "residual": xr},
        "tracks": tfreq,
    }


def _run_sps(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    tfreq, tmag, tphase, env = spsModel.spsModelAnal(
        x,
        fs,
        w,
        p["N"],
        p["H"],
        p["t"],
        p["minSineDur"],
        p["maxnSines"],
        p["freqDevOffset"],
        p["freqDevSlope"],
        p["stocf"],
    )
    y, ys, yst = spsModel.spsModelSynth(
        tfreq, tmag, tphase, env, SYNTH_N, p["H"], fs
    )
    return {
        "y": y,
        "components": {"sines": ys, "stochastic": yst},
        "tracks": tfreq,
        "stocEnv": env,
    }


def _run_hpr(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    hfreq, hmag, hphase, xr = hprModel.hprModelAnal(
        x,
        fs,
        w,
        p["N"],
        p["H"],
        p["t"],
        p["minSineDur"],
        p["nH"],
        p["minf0"],
        p["maxf0"],
        p["f0et"],
        p["harmDevSlope"],
    )
    y, yh = hprModel.hprModelSynth(
        hfreq, hmag, hphase, xr, SYNTH_N, p["H"], fs
    )
    return {
        "y": y,
        "components": {"harmonics": yh, "residual": xr},
        "tracks": hfreq,
        "f0": hfreq[:, 0],
    }


def _run_hps(x: np.ndarray, fs: int, w: np.ndarray, p: dict) -> Result:
    hfreq, hmag, hphase, env = hpsModel.hpsModelAnal(
        x,
        fs,
        w,
        p["N"],
        p["H"],
        p["t"],
        p["nH"],
        p["minf0"],
        p["maxf0"],
        p["f0et"],
        p["harmDevSlope"],
        p["minSineDur"],
        SYNTH_N,
        p["stocf"],
    )
    y, yh, yst = hpsModel.hpsModelSynth(
        hfreq, hmag, hphase, env, SYNTH_N, p["H"], fs
    )
    return {
        "y": y,
        "components": {"harmonics": yh, "stochastic": yst},
        "tracks": hfreq,
        "f0": hfreq[:, 0],
        "stocEnv": env,
    }


MODELS: dict[str, dict[str, Any]] = {
    "dft": {"label": "DFT", "extra": [], "run": _run_dft},
    "stft": {"label": "STFT", "extra": [], "run": _run_stft},
    "sine": {"label": "Sinusoidal", "extra": SINE, "run": _run_sine},
    "harmonic": {
        "label": "Harmonic",
        "extra": HARMONIC,
        "run": _run_harmonic,
    },
    "stochastic": {
        "label": "Stochastic",
        "common": STOCHASTIC_COMMON,
        "extra": STOCHASTIC,
        "run": _run_stochastic,
    },
    "spr": {"label": "Sine + Residual", "extra": SINE, "run": _run_spr},
    "sps": {
        "label": "Sine + Stochastic",
        "extra": SINE + STOCHASTIC,
        "run": _run_sps,
    },
    "hpr": {
        "label": "Harmonic + Residual",
        "extra": HARMONIC,
        "run": _run_hpr,
    },
    "hps": {
        "label": "Harmonic + Stochastic",
        "extra": HARMONIC + STOCHASTIC,
        "run": _run_hps,
    },
}


def model_params(model_id: str) -> list[dict]:
    model = MODELS[model_id]
    return model.get("common", COMMON) + model["extra"]


def list_models() -> list[dict]:
    return [
        {"id": mid, "label": m["label"], "params": model_params(mid)}
        for mid, m in MODELS.items()
    ]


def resolve_params(model_id: str, raw: Any) -> dict:
    """Fill defaults, coerce types and range-check against the spec."""
    if not isinstance(raw, dict):
        raise ValueError("params must be a JSON object")
    out: dict[str, Any] = {}
    for spec in model_params(model_id):
        name = spec["name"]
        value = raw.get(name, spec["default"])
        if spec["type"] == "choice":
            if value not in spec["choices"]:
                raise ValueError(f"{name} must be one of {spec['choices']}")
        else:
            try:
                value = int(value) if spec["type"] == "int" else float(value)
            except (TypeError, ValueError):
                raise ValueError(f"{name} must be a number")
            if not spec["min"] <= value <= spec["max"]:
                raise ValueError(
                    f"{name} must be between {spec['min']} and {spec['max']}"
                )
        out[name] = value
    if not UF.isPower2(out["N"]):
        raise ValueError(f"FFT size (N={out['N']}) is not a power of 2")
    if "M" not in out:
        out.update(window="hamming", M=out["N"] - 1)
    if model_id == "stochastic" and out["N"] > 4 * out["H"]:
        raise ValueError(
            f"FFT size (N={out['N']}) must be at most 4 times "
            f"the hop size (H={out['H']}) for the stochastic model"
        )
    if out["M"] > out["N"]:
        raise ValueError(
            f"Window size (M={out['M']}) is bigger than FFT size "
            f"(N={out['N']})"
        )
    return out


def make_window(p: dict) -> np.ndarray:
    return get_window(p["window"], p["M"])


def run_model(
    model_id: str, x: np.ndarray, fs: int, w: np.ndarray, p: dict
) -> Result:
    runner: Runner = MODELS[model_id]["run"]
    return runner(x, fs, w, p)
