import requests
import json
import subprocess
import sys
import os
import warnings
warnings.filterwarnings('ignore')

os.environ['HTTP_PROXY'] = ''
os.environ['HTTPS_PROXY'] = ''
os.environ['http_proxy'] = ''
os.environ['https_proxy'] = ''

proxies = {'http': None, 'https': None}
download_dir = os.path.join(os.path.dirname(__file__), 'whl_cache')

def find_compatible_wheel(package_name, max_version=None):
    print(f"  查找 {package_name}...")
    r = requests.get(f'https://pypi.org/pypi/{package_name}/json', verify=False, proxies=proxies)
    data = json.loads(r.content)
    
    candidates = []
    for ver, files in data['releases'].items():
        if max_version and not ver.startswith(max_version):
            continue
        for f in files:
            fn = f['filename']
            requires_python = f.get('requires_python') or ''
            if fn.endswith('.whl'):
                if 'cp38' in fn and 'win_amd64' in fn:
                    if '>=3.10' not in requires_python and '>=3.11' not in requires_python:
                        candidates.append((ver, f['url'], fn))
                elif 'py3' in fn and 'none' in fn and 'any' in fn:
                    if '>=3.10' not in requires_python and '>=3.11' not in requires_python:
                        candidates.append((ver, f['url'], fn))
    
    candidates.sort(key=lambda x: x[0], reverse=True)
    
    if candidates:
        ver, url, fn = candidates[0]
        print(f"  找到: {package_name} {ver}")
        path = os.path.join(download_dir, fn)
        if not os.path.exists(path):
            print(f"  下载: {fn}...")
            r = requests.get(url, verify=False, proxies=proxies)
            with open(path, 'wb') as f:
                f.write(r.content)
            print(f"  完成: {len(r.content)} bytes")
        return path
    
    print(f"  未找到兼容版本")
    return None

for pkg in ['pdfminer.six']:
    path = find_compatible_wheel(pkg)
    if path:
        result = subprocess.run(
            [sys.executable, '-m', 'pip', 'install', path, '--no-deps'],
            capture_output=True, text=True
        )
        status = "成功" if result.returncode == 0 else f"失败: {result.stderr[:100]}"
        print(f"  {pkg}: {status}")

try:
    from pdfminer.high_level import extract_text
    print("pdfminer.six OK!")
except ImportError as e:
    print(f"pdfminer.six 失败: {e}")
