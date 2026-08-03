# ═══════════════════════════════════════════════
# serve.py — 개발용 웹서버 (실행: python serve.py)
# 일반 http.server와 같지만, 모든 파일에 "캐시 저장 금지" 딱지를 붙여 보냄.
# → 브라우저가 옛 파일을 기억해서 새 수정이 안 보이는 문제를 막아줌.
# ═══════════════════════════════════════════════

import http.server                                   # 파이썬 기본 웹서버 도구 가져오기

PORT = 8123                                          # 사용할 포트 번호 (주소: localhost:8123)


class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    """파일을 보낼 때 '캐시 금지' 헤더를 함께 붙이는 처리기"""

    def end_headers(self):                           # 응답 머리말(헤더)을 마무리하기 직전에
        self.send_header("Cache-Control", "no-store, must-revalidate")  # "저장하지 말고 매번 새로 받아라"
        self.send_header("Expires", "0")             # "이 파일의 유효기간은 0초" (옛 브라우저용 보조 딱지)
        super().end_headers()                        # 원래 하던 마무리 작업 계속


# 서버 시작: 이 폴더의 파일들을 localhost:8123 으로 내보냄 (Ctrl+C 로 종료)
print(f"개발 서버 시작: http://localhost:{PORT}  (종료: Ctrl+C)")
http.server.ThreadingHTTPServer(("", PORT), NoCacheHandler).serve_forever()
