"""Playwright end-to-end smoke test against the production Vite build (dist/).

By default, serves dist/ over a local ephemeral port and bridges the qimen Web Worker
directly to the real Python api/qimen.py run_analysis() engine so CI never flakes on
external CDN outages while still exercising 100% of the built React SPA, routing,
localStorage casebook sync, and real Python calculation engine.

Pass --live-pyodide to skip the bridge and exercise real jsDelivr Pyodide loading.
"""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import sys
import threading

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[2]
DIST_DIR = ROOT / 'dist'
sys.path.insert(0, str(ROOT / 'api'))

from qimen import run_analysis  # noqa: E402


class DistAndBridgeHandler(SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        return

    def do_POST(self):
        if self.path != '/__e2e_qimen__':
            self.send_error(404)
            return
        length = int(self.headers.get('Content-Length', '0'))
        raw = self.rfile.read(length).decode('utf-8')
        try:
            payload = json.loads(raw)
            result = run_analysis(payload)
            body = json.dumps({'ok': True, 'result': result}, ensure_ascii=False).encode('utf-8')
            status = 200
        except Exception as exc:
            body = json.dumps({'ok': False, 'error': str(exc)}, ensure_ascii=False).encode('utf-8')
            status = 400
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.end_headers()
        self.wfile.write(body)


WORKER_BRIDGE_SCRIPT = """
(() => {
  const NativeWorker = window.Worker;
  window.Worker = function BridgedWorker(scriptURL, options) {
    const urlStr = String(scriptURL || '');
    if (!urlStr.includes('qimenWorker')) {
      return new NativeWorker(scriptURL, options);
    }
    const stub = {
      onmessage: null,
      onerror: null,
      onmessageerror: null,
      terminate() {},
      postMessage(data) {
        const { id, input } = data || {};
        fetch('/__e2e_qimen__', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        })
          .then((resp) => resp.json())
          .then((payload) => {
            if (typeof stub.onmessage === 'function') {
              if (payload.ok) stub.onmessage({ data: { id, result: payload.result } });
              else stub.onmessage({ data: { id, error: payload.error || '计算失败' } });
            }
          })
          .catch((err) => {
            if (typeof stub.onmessage === 'function') {
              stub.onmessage({ data: { id, restart: true, error: String(err) } });
            }
          });
      },
    };
    return stub;
  };
})();
"""


def _launch_browser(p):
    chrome_candidates = [
        os.environ.get('CHROME_BIN', ''),
        '/usr/bin/google-chrome',
        '/usr/bin/chromium',
        '/usr/bin/chromium-browser',
    ]
    for exe in chrome_candidates:
        if exe and Path(exe).is_file():
            return p.chromium.launch(executable_path=exe, headless=True)
    return p.chromium.launch(headless=True)


def run_smoke(live_pyodide=False):
    if not (DIST_DIR / 'index.html').is_file():
        raise RuntimeError(f'Missing production build at {DIST_DIR}. Run `npm run build` first.')

    handler = partial(DistAndBridgeHandler, directory=str(DIST_DIR))
    server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    port = server.server_address[1]
    thread = threading.Thread(target=server.serve_forever, daemon=True)
    thread.start()
    base_url = f'http://127.0.0.1:{port}'

    console_errors = []
    page_errors = []

    try:
        with sync_playwright() as p:
            browser = _launch_browser(p)
            context = browser.new_context(viewport={'width': 1280, 'height': 900})
            if not live_pyodide:
                context.add_init_script(WORKER_BRIDGE_SCRIPT)
            page = context.new_page()
            page.on('console', lambda msg: console_errors.append(msg.text) if msg.type == 'error' else None)
            page.on('pageerror', lambda err: page_errors.append(str(err)))

            # 1. Home page
            page.goto(f'{base_url}/', wait_until='networkidle')
            page.get_by_role('link', name='排盘').first.wait_for(timeout=10000)
            page.get_by_role('link', name='复盘工具').first.wait_for(timeout=10000)
            assert page.locator('main').first.is_visible(), 'Home main container not visible'

            # 2. Divination page: initial 9-palace chart + verdict
            page.goto(f'{base_url}/#/divination', wait_until='networkidle')
            page.locator('[role="grid"][aria-label="奇门遁甲九宫盘"]').wait_for(timeout=30000)
            assert page.locator('[role="gridcell"]').count() == 9, 'Expected 9 palace cells'
            page.get_by_text('玄枢智能断盘分析结果').wait_for(timeout=30000)

            # 3. Domain question (weather) -> weather-specific verdict
            question_box = page.locator('textarea').first
            question_box.fill('明天天气怎么样')
            page.get_by_role('button', name='立即预测').click()
            page.get_by_text('问晴雨气象').wait_for(timeout=30000)
            verdict_section = page.locator('section[aria-label="奇门预测分析结果"]')
            verdict_text = verdict_section.inner_text()
            assert '天蓬' in verdict_text and '天英' in verdict_text, 'Weather verdict missing 天蓬/天英'

            # 3b. Click palace link inside verdict -> highlights corresponding gridcell
            palace_btn = verdict_section.locator('button[title^="点击高亮并查看上方"]').first
            palace_btn.wait_for(timeout=5000)
            palace_btn.click()
            assert page.locator('[role="gridcell"][aria-pressed="true"]').count() == 1, 'Expected palace cell to be highlighted'

            # 4. Save to casebook -> navigate to /tools?tab=cases -> verify persisted record
            page.get_by_role('button', name='存入本地复盘册').click()
            tools_link = page.get_by_role('link', name='前往复盘工具查看 →')
            tools_link.wait_for(timeout=5000)
            tools_link.click()
            page.wait_for_url('**/tools?tab=cases', timeout=5000)
            page.get_by_text('本地案例复盘').wait_for(timeout=5000)
            page.get_by_text('明天天气怎么样').wait_for(timeout=5000)
            page.get_by_text('原断结论与建议').wait_for(timeout=5000)
            assert page.get_by_role('button', name='删除').first.is_visible(), 'Expected single-record delete button'

            # 5. Secondary routes render without errors
            for route, heading in [
                ('/#/knowledge', '奇门遁甲'),
                ('/#/cases', '案例'),
                ('/#/about', '关于'),
            ]:
                page.goto(f'{base_url}{route}', wait_until='networkidle')
                assert heading in page.locator('body').inner_text(), f'Route {route} missing expected content {heading}'

            browser.close()
    finally:
        server.shutdown()
        server.server_close()

    if page_errors or console_errors:
        raise AssertionError(f'Browser errors detected: page_errors={page_errors}, console_errors={console_errors}')

    print('E2E 冒烟测试全部通过：首页 → 排盘与九宫 → 天气专项断语 → 存入复盘册 → /tools 核验 → 知识/案例/关于页（0 控制台报错）。')


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--live-pyodide', action='store_true', help='Use live jsDelivr Pyodide instead of local Python bridge')
    args = parser.parse_args()
    run_smoke(live_pyodide=args.live_pyodide)
