
from flask import Flask, request, jsonify
from flask_cors import CORS
import whisper
import os
import uuid
import shutil
import re

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = "uploads"
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

model = None


def get_model():
    global model

    if model is None:
        print("Loading Whisper model...")
        model = whisper.load_model("base")
        print("Whisper model loaded successfully")

    return model


@app.route("/", methods=["GET"])
def home():
    return jsonify({
        "message": "JoVision Clinic Voice API is running"
    })


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "ffmpeg": shutil.which("ffmpeg") is not None
    })


@app.route("/transcribe", methods=["POST"])
def transcribe():

    if "audio" not in request.files:
        return jsonify({
            "error": "No audio file provided"
        }), 400

    audio = request.files["audio"]

    if not audio.filename:
        return jsonify({
            "error": "Empty filename"
        }), 400

    filename = f"{uuid.uuid4().hex}.mp4"
    filepath = os.path.join(UPLOAD_FOLDER, filename)

    try:
        if not shutil.which("ffmpeg"):
            return jsonify({
                "error": "FFmpeg was not found"
            }), 500

        audio.save(filepath)

        if os.path.getsize(filepath) < 1000:
            return jsonify({
                "error": "Audio file is too small"
            }), 400

        result = get_model().transcribe(
            filepath,
            language="ar",
            fp16=False
        )

        transcript = result["text"].strip()

        return jsonify({
            "transcript": transcript
        })

    except Exception as error:
        print("TRANSCRIPTION ERROR:", repr(error))

        return jsonify({
            "error": str(error)
        }), 500

    finally:
        if os.path.exists(filepath):
            os.remove(filepath)


@app.route("/parse", methods=["POST"])
def parse():

    data = request.get_json(silent=True) or {}
    transcript = data.get("transcript", "").strip()

    if not transcript:
        return jsonify({
            "error": "Transcript is required"
        }), 400

    fields = {
        "patient_name": "",
        "age": "",
        "chief_complaint": "",
        "diagnosis": "",
        "prescription": "",
        "notes": ""
    }

    patterns = {
        "patient_name": r"patient is\s+([^,.]+)",
        "age": r"age\s+(\d+)",
        "chief_complaint": r"complains of\s+([^,.]+)",
        "diagnosis": r"diagnosed with\s+([^,.]+)",
        "prescription": r"prescribe\s+([^,.]+)"
    }

    for field, pattern in patterns.items():
        match = re.search(pattern, transcript, re.IGNORECASE)

        if match:
            fields[field] = match.group(1).strip()

    fields["notes"] = transcript

    return jsonify(fields)


if __name__ == "__main__":
    print("FFmpeg path:", shutil.which("ffmpeg"))

    app.run(
        host="0.0.0.0",
        port=5000,
        debug=False
    )
