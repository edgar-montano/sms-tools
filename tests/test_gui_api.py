import base64
import io
import json

import numpy as np
import pytest
from fastapi.testclient import TestClient
from scipy.io import wavfile

from smstools.gui.api import app

client = TestClient(app)

FS = 22050
MODEL_IDS = [
    "dft",
    "stft",
    "sine",
    "harmonic",
    "stochastic",
    "spr",
    "sps",
    "hpr",
    "hps",
]
SMALL = {"M": 511, "N": 1024, "H": 256, "nH": 10, "maxf0": 500}


def _harmonic(seconds=1.0, fs=FS, f0=220.0):
    n = np.arange(int(seconds * fs))
    x = sum(np.sin(2 * np.pi * f0 * k * n / fs) / k for k in (1, 2, 3, 4))
    return 0.3 * x / 2


def _wav(x, fs=FS):
    buf = io.BytesIO()
    wavfile.write(buf, fs, np.int16(x * 32767))
    return buf.getvalue()


def _post(model, wav, params=None):
    return client.post(
        f"/api/analyze/{model}",
        files={"file": ("a.wav", wav, "audio/wav")},
        data={"params": json.dumps(params or SMALL)},
    )


def test_models_listing_has_all_models_and_specs():
    body = client.get("/api/models").json()
    assert [m["id"] for m in body] == MODEL_IDS
    for model in body:
        for p in model["params"]:
            assert {"name", "label", "type", "default"} <= p.keys()


@pytest.mark.parametrize("model", MODEL_IDS)
def test_analyze_returns_expected_keys(model):
    r = _post(model, _wav(_harmonic()))
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["fs"] == FS
    assert abs(body["duration"] - 1.0) < 1e-3
    assert len(body["waveform"]["t"]) <= 2000
    spec = body["spectrogram"]
    assert spec["frames"] <= 1000 and spec["bins"] <= 1024
    assert len(base64.b64decode(spec["b64"])) == spec["frames"] * spec["bins"]
    assert {"input", "output"} <= body["audio"].keys()
    wavfile.read(io.BytesIO(base64.b64decode(body["audio"]["output"])))
    if model in {"sine", "harmonic", "spr", "sps", "hpr", "hps"}:
        assert body["tracks"]["freq"]
    if model in {"harmonic", "hpr", "hps"}:
        assert len(body["f0"]) > 0
    if model in {"stochastic", "sps", "hps"}:
        assert len(body["stocEnv"]) > 0
    if model in {"spr", "hpr"}:
        assert "residual" in body["audio"]
    if model in {"sps", "hps"}:
        assert "stochastic" in body["audio"]


def test_stereo_is_accepted():
    x = _harmonic(0.5)
    stereo = np.stack([x, 0.5 * x], axis=1)
    r = _post("stft", _wav(stereo))
    assert r.status_code == 200, r.text


def test_stereo_int16_is_scaled_like_mono():
    n = np.arange(FS // 2)
    x = 0.5 * np.sin(2 * np.pi * 220.0 * n / FS)
    mono = _post("stft", _wav(x)).json()
    stereo = _post("stft", _wav(np.stack([x, x], axis=1))).json()
    mono_max = max(mono["waveform"]["max"])
    assert abs(max(stereo["waveform"]["max"]) - mono_max) < 0.01 * mono_max
    assert (
        abs(stereo["spectrogram"]["dbMax"] - mono["spectrogram"]["dbMax"]) <= 1
    )


@pytest.mark.parametrize(
    "params",
    [
        {"M": 511, "N": 1000},
        {"M": 511, "N": 256},
        {"M": 511, "N": 1024, "H": 0},
    ],
)
def test_bad_params_return_422(params):
    r = _post("stft", _wav(_harmonic(0.2)), params)
    assert r.status_code == 422
    assert r.json()["detail"]


def test_input_longer_than_30_s_is_rejected():
    r = _post("dft", _wav(np.zeros(31 * 8000), 8000))
    assert r.status_code in (413, 422)


def _spec(model):
    return next(
        m for m in client.get("/api/models").json() if m["id"] == model
    )


@pytest.mark.parametrize("model", MODEL_IDS)
def test_every_model_runs_with_its_own_defaults(model):
    defaults = {p["name"]: p["default"] for p in _spec(model)["params"]}
    r = _post(model, _wav(_harmonic()), defaults)
    assert r.status_code == 200, r.text


def test_stochastic_hides_window_params():
    names = {p["name"] for p in _spec("stochastic")["params"]}
    assert {"window", "M", "t"}.isdisjoint(names)


def test_stochastic_rejects_fft_much_larger_than_hop():
    r = _post("stochastic", _wav(_harmonic(0.5)), {"N": 2048, "H": 256})
    assert r.status_code == 422
    assert "at most 4 times" in r.json()["detail"]
