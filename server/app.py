
from flask import Flask, request, jsonify
from flask_cors import CORS
import whisper
import os
import uuid
import shutil
import re
import glob

app = Flask(__name__)
CORS(app)

UPLOAD_FOLDER = os.path.join(os.path.dirname(__file__), "uploads")
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

model = None


def setup_ffmpeg():
    ffmpeg_path = shutil.which("ffmpeg")

    if ffmpeg_path:
        return ffmpeg_path

    local_app_data = os.environ.get("LOCALAPPDATA", "")

    if local_app_data:
        pattern = os.path.join(
            local_app_data,
            "Microsoft",
            "WinGet",
            "Packages",
            "Gyan.FFmpeg*",
            "ffmpeg-*",
            "bin"
        )

        for folder in glob.glob(pattern):
            executable = os.path.join(folder, "ffmpeg.exe")

            if os.path.isfile(executable):
                os.environ["PATH"] = (
                    folder + os.pathsep + os.environ.get("PATH", "")
                )
                return executable

    return shutil.which("ffmpeg")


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
    ffmpeg = setup_ffmpeg()

    return jsonify({
        "status": "ok",
        "ffmpeg": ffmpeg is not None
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

    extension = os.path.splitext(audio.filename)[1].lower()

    if extension not in [".wav", ".m4a", ".mp3", ".mp4"]:
        return jsonify({
            "error": "Unsupported audio format"
        }), 400

    filename = f"{uuid.uuid4().hex}{extension}"
    filepath = os.path.join(UPLOAD_FOLDER, filename)

    try:
        ffmpeg = setup_ffmpeg()

        if not ffmpeg:
            return jsonify({
                "error": "FFmpeg was not found"
            }), 500

        audio.save(filepath)

        file_size = os.path.getsize(filepath)

        print("Audio file:", filename)
        print("Audio size:", file_size, "bytes")

        if file_size < 1000:
            return jsonify({
                "error": "Audio file is too small"
            }), 400

        print("Starting Arabic transcription...")

        result = get_model().transcribe(
            filepath,
            language="ar",
            task="transcribe",
            fp16=False,
            temperature=0
        )

        transcript = result["text"].strip()

        print("Detected language:", result.get("language"))
        print("Transcription result:", repr(transcript))

        if not transcript:
            return jsonify({
                "error": "No speech detected. Please speak clearly and try again.",
                "text": "",
                "transcript": ""
            }), 200

        return jsonify({
            "success": True,
            "text": transcript,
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

    data = request.get_json(silent=True)

    if not isinstance(data, dict):
        return jsonify({
            "error": "Invalid JSON body"
        }), 400

    transcript = data.get("transcript", "")

    if not isinstance(transcript, str) or not transcript.strip():
        return jsonify({
            "error": "Transcript is required"
        }), 400

    transcript = transcript.strip()

    fields = {
        "patient_name": "",
        "age": "",
        "chief_complaint": "",
        "diagnosis": "",
        "prescription": "",
        "notes": ""
    }

    patterns = {
        "patient_name": [
            r"patient is\s+([^,.،]+)",
            r"patient name\s*[:：]?\s*([^,.،]+)",
            r"اسم المريض\s*[:：]?\s*([^,.،]+)"
        ],
        "age": [
            r"\bage\s*[:：]?\s*(\d+)",
            r"العمر\s*[:：]?\s*(\d+)"
        ],
        "chief_complaint": [
            r"complains of\s+([^,.،]+)",
            r"chief complaint\s*[:：]?\s*([^,.،]+)",
            r"يعاني من\s+([^,.،]+)",
            r"الشكوى\s*[:：]?\s*([^,.،]+)"
        ],
        "diagnosis": [
            r"diagnosed with\s+([^,.،]+)",
            r"diagnosis\s*[:：]?\s*([^,.،]+)",
            r"التشخيص\s*[:：]?\s*([^,.،]+)"
        ],
        "prescription": [
            r"prescribe\s+([^,.،]+)",
            r"prescription\s*[:：]?\s*([^,.،]+)",
            r"العلاج\s*[:：]?\s*([^,.،]+)",
            r"وصف\s+([^,.،]+)"
        ]
    }

    for field, field_patterns in patterns.items():
        for pattern in field_patterns:
            match = re.search(
                pattern,
                transcript,
                re.IGNORECASE
            )

            if match:
                fields[field] = match.group(1).strip()
                break

    fields["notes"] = transcript

    return jsonify(fields)


if __name__ == "__main__":

    print("FFmpeg path:", setup_ffmpeg())

    app.run(
        host="0.0.0.0",
        port=5055,
        debug=False
    )
