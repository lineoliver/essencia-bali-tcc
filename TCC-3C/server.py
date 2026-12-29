# Servidor da Essência Bali
# Entrega os arquivos do site e faz o proxy seguro do chat com Gemini.
# A chave GEMINI_API_KEY fica no ambiente do servidor, nunca no navegador.

from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse
from urllib.request import Request, urlopen
from urllib.error import HTTPError, URLError
import json
import mimetypes
import os
from pathlib import Path

ROOT = Path(__file__).resolve().parent
PORT = int(os.getenv("PORT", "8080"))


class EssenceServer(BaseHTTPRequestHandler):
    """Servidor local simples, seguro para arquivos estáticos e respostas do chat."""

    def send_json(self, status, payload):
        data = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_POST(self):
        if urlparse(self.path).path != "/api/chat":
            self.send_json(404, {"error": "Endpoint não encontrado."})
            return

        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 30000:
                self.send_json(413, {"error": "Mensagem muito grande."})
                return

            body = json.loads(self.rfile.read(length).decode("utf-8") or "{}")
            message = body.get("message", "")
            history = body.get("history", [])

            if not isinstance(message, str) or not message.strip():
                self.send_json(400, {"error": "Escreva uma pergunta antes de enviar."})
                return

            api_key = os.getenv("GEMINI_API_KEY")
            if not api_key:
                self.send_json(503, {"error": "Chat indisponível: configure GEMINI_API_KEY no servidor."})
                return

            # Converte o histórico recente para o formato Gemini.
            contents = []
            for item in history:
                if not isinstance(item, dict):
                    continue
                role = item.get("role")
                text = item.get("text")
                if role in ("user", "model") and isinstance(text, str):
                    contents.append({"role": role, "parts": [{"text": text}]})
            contents.append({"role": "user", "parts": [{"text": message.strip()}]})

            model = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")
            url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent?key={api_key}"
            payload = json.dumps({
                "systemInstruction": {"parts": [{"text": (
                    "Você é o Guia Essência da Essência Bali. Responda em português brasileiro "
                    "de forma verdadeira, clara, útil e acolhedora. Não invente fatos, não diagnostique "
                    "doenças e não prescreva tratamentos. Para saúde, incentive profissionais habilitados."
                )}]},
                "contents": contents[-13:],
                "generationConfig": {"temperature": 0.7, "maxOutputTokens": 800}
            }, ensure_ascii=False).encode("utf-8")

            request = Request(url, data=payload, headers={"Content-Type": "application/json"}, method="POST")
            with urlopen(request, timeout=30) as gemini:
                data = json.loads(gemini.read().decode("utf-8"))

            answer = ""
            candidates = data.get("candidates") or []
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                answer = "".join(part.get("text", "") for part in parts).strip()

            if not answer:
                self.send_json(502, {"error": "O assistente não conseguiu gerar uma resposta."})
                return

            self.send_json(200, {"answer": answer})
        except HTTPError as error:
            try:
                detail = json.loads(error.read().decode("utf-8")).get("error", {}).get("message")
            except Exception:
                detail = None
            self.send_json(error.code, {"error": detail or "A API Gemini recusou a solicitação."})
        except URLError:
            self.send_json(502, {"error": "Não foi possível conectar à API Gemini."})
        except Exception as error:
            self.send_json(400, {"error": str(error)})

    def do_GET(self):
        path = urlparse(self.path).path
        relative = "index.html" if path == "/" else path.lstrip("/")
        file_path = (ROOT / relative).resolve()

        # Impede acesso fora da pasta do projeto.
        if ROOT not in file_path.parents and file_path != ROOT:
            self.send_error(403)
            return

        if not file_path.is_file():
            self.send_error(404, "Página não encontrada")
            return

        content_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
        data = file_path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, format_string, *args):
        print(format_string % args)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("0.0.0.0", PORT), EssenceServer)
    print(f"Essência Bali disponível em http://localhost:{PORT}")
    if not os.getenv("GEMINI_API_KEY"):
        print("Chat aguardando GEMINI_API_KEY no ambiente do servidor.")
    server.serve_forever()
