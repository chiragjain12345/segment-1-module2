"""Small ElevenLabs helpers. The API key is read from the XI_API_KEY environment variable only."""
import json, os, urllib.request, urllib.error, uuid

KEY = os.environ.get('XI_API_KEY', '')
VOICES = {
    'Narrator': '7wlfJf72PCt9FjPj0Beg',   # Nishi - Hindi-English & Storytelling
    'PIC': '9PvnT6XRzlljoaDG6Knu',        # Ranbir Merchant - Warm & Friendly
    'Cousin': 'a9paacvZxTlkONiCPzfC',     # Dev Shah - Warm and Professional
    'Word': '7wlfJf72PCt9FjPj0Beg',       # glossary words: narrator voice
}
MODEL = 'eleven_v3'

def tts(text, speaker, seed, fmt='mp3_44100_128', stability=0.5):
    body = json.dumps({'text': text, 'model_id': MODEL, 'seed': seed,
                       'voice_settings': {'stability': stability, 'similarity_boost': 0.75}}).encode()
    req = urllib.request.Request(f'https://api.elevenlabs.io/v1/text-to-speech/{VOICES[speaker]}?output_format={fmt}', data=body,
                                 headers={'xi-api-key': KEY, 'Content-Type': 'application/json', 'Accept': 'audio/mpeg'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return r.read()

def stt(path, lang='en'):
    b = '----x' + uuid.uuid4().hex
    data = open(path, 'rb').read()
    parts = []
    for k, v in (('model_id', 'scribe_v1'), ('language_code', lang), ('tag_audio_events', 'false')):
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    parts.append(f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="{os.path.basename(path)}"\r\nContent-Type: application/octet-stream\r\n\r\n'.encode() + data + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    req = urllib.request.Request('https://api.elevenlabs.io/v1/speech-to-text', data=b''.join(parts),
                                 headers={'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={b}'})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.load(r).get('text', '')
